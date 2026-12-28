import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type { IAutoMovieHumanSkinMark, IAutoMovieHumanSkinMarks, IAutoMovieHumanSkinSites, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SKIN_MARK_KINDS } from "./HUMAN_SKIN_MARK_KINDS";
import type { HumanSkinMarkName } from "./HumanSkinMarkName";
import type { IHumanPlacedSkinMark } from "./IHumanPlacedSkinMark";
import type { IHumanSkinMarkField } from "./IHumanSkinMarkField";
import type { IHumanSkinMarkKind } from "./IHumanSkinMarkKind";
import type { IHumanSkinMarkLayer } from "./IHumanSkinMarkLayer";
import type { IHumanSkinMarkTable } from "./IHumanSkinMarkTable";
import type { IHumanSkinMarks } from "./IHumanSkinMarks";
import type { IHumanSkinMarksInput } from "./IHumanSkinMarksInput";
import { castHumanSkinMarks } from "./castHumanSkinMarks";
import { listHumanSkinMarkLayers } from "./listHumanSkinMarkLayers";
import { prepareHumanSkinMarks } from "./prepareHumanSkinMarks";
import { rippleHumanSkinMark } from "./rippleHumanSkinMark";

type IName = HumanSkinMarkName;

/** A flat sheet of square cells, millimetres. */
interface ISheet {
  readonly cells: number;
  readonly width: number;
  readonly height: number;
  readonly mesh: Omit<IHumanSkinMarksInput, "fields" | "filterRadiusMm">;
}

const NAMES: readonly IName[] = Object.keys(HUMAN_SKIN_MARK_KINDS) as IName[];

function sheet(width: number, height: number = width, cells: number = 20): ISheet {
  const positions: number[] = [];
  const coordinates: number[] = [];
  const indices: number[] = [];
  for (let j: number = 0; j <= cells; ++j)
    for (let i: number = 0; i <= cells; ++i) {
      positions.push((i / cells) * width / 1000, (j / cells) * height / 1000, 0);
      coordinates.push(0, j / cells, i / cells);
      if (i === cells || j === cells) continue;
      const a: number = j * (cells + 1) + i;
      indices.push(a, a + 1, a + cells + 2, a, a + cells + 2, a + cells + 1);
    }
  return { cells, width, height, mesh: { positions, coordinates, indices, owners: ["sheet"] } };
}

/** A plain round field over the whole sheet with the given changes. */
function field(on: ISheet, changes: Partial<IHumanSkinMarkField>): IHumanSkinMarkField {
  return {
    name: "test", stream: 40, seed: 1, weights: new Float64Array(on.mesh.positions.length / 3).fill(1),
    population: { type: "density", perSquareCm: 1 }, amount: 1, fade: 0.1, diameterMm: 4, spread: 2,
    contrast: 1, variation: 0, softness: 0, irregularity: 0, relief: 0, ...changes,
  };
}

function prepare(on: ISheet, fields: readonly IHumanSkinMarkField[], filterRadiusMm: number = 0.1): IHumanSkinMarks {
  return prepareHumanSkinMarks({ ...on.mesh, fields, filterRadiusMm });
}

/** Coverage of every field at a place of the sheet, millimetres. */
function read(on: ISheet, marks: IHumanSkinMarks, x: number, y: number): number[] {
  const s: number = (x / on.width) * on.cells;
  const t: number = (y / on.height) * on.cells;
  const i: number = Math.min(on.cells - 1, Math.floor(s));
  const j: number = Math.min(on.cells - 1, Math.floor(t));
  const [u, v]: [number, number] = [s - i, t - j];
  const cell: number = 2 * (j * on.cells + i);
  const out: number[] = marks.tables.map((): number => 0);
  if (u >= v) marks.sample(cell, 1 - u, u - v, v, out);
  else marks.sample(cell + 1, 1 - v, u, v - u, out);
  return out;
}

/** Identity and place of every mark with one of its numbers, by default its share of the contrast. */
function shares(table: IHumanSkinMarkTable, values: ArrayLike<number> = table.share): Map<string, number> {
  return new Map(Array.from({ length: table.count }, (_: unknown, m: number): [string, number] => [
    [
      table.address[2 * m], table.address[2 * m + 1], table.ordinal[m], ...table.weights.subarray(3 * m, 3 * m + 3),
    ].join(":"),
    values[m]!,
  ]));
}

/** The authored kinds lowered onto a sheet, every place at its share. */
function lower(
  on: ISheet, marks: IAutoMovieHumanSkinMarks, seed: number = 0, closed?: Uint8Array,
): IHumanSkinMarkLayer[] {
  return listHumanSkinMarkLayers(
    { seed, marks },
    (places): Float64Array => new Float64Array(on.mesh.positions.length / 3).fill(places.cheeks ?? places.arms ?? 0),
    (placed, sizeMm): readonly IHumanPlacedSkinMark[] => castHumanSkinMarks({
      positions: on.mesh.positions, corners: on.mesh.indices, bones: BONES,
      closed: closed ?? new Uint8Array(on.mesh.indices.length / 3),
    }, placed, sizeMm, (_: number, reason: string): void => { misses.push(reason); }),
    closed,
  );
}

/** Two joints 100 mm behind a sheet, over its middle and 40 mm beside it. */
const BONES: readonly IAutoMovieResolvedBone[] = [["one", 0.05], ["two", 0.09]].map(([bone, x]) => ({
  bone, worldPosition: { x, y: 0.05, z: -0.1 },
})) as unknown as IAutoMovieResolvedBone[];

/** Reasons of the places without skin. */
const misses: string[] = [];

test("every kind grows from nothing by adding marks and never moves one", (): void => {
  // 600 by 600 mm hold several of every kind, the rarest ranked ones included.
  const on: ISheet = sheet(600);
  for (const name of NAMES) {
    assert.deepEqual(lower(on, { [name]: { amount: 0 } }), [], name);
    assert.deepEqual(lower(on, { [name]: { amount: 1, contrast: 0 } }), [], name);
    let before: Map<string, number> = new Map();
    let sizes: Map<string, number> = new Map();
    for (const amount of [0.05, 0.3, 0.31, 0.7, 1]) {
      const table: IHumanSkinMarkTable =
        prepare(on, lower(on, { [name]: { amount, sites: { cheeks: 1 } } })).tables[0]!;
      const now: Map<string, number> = shares(table);
      const radii: Map<string, number> = shares(table, table.radiusMm);
      // Only a kind with an onset spreads. A hundredth of the amount is a tenth of the time in which
      // a mark comes in, so it adds at most a tenth of the largest radius and the spread of all marks.
      for (const [mark, radius] of sizes) {
        const wider: number = radii.get(mark)! / radius;
        if (HUMAN_SKIN_MARK_KINDS[name].onset === undefined) assert.equal(wider, 1, `${name} changes size`);
        else assert.ok(wider > 1 && (amount !== 0.31 || radii.get(mark)! - radius < 0.11 * HUMAN_SKIN_MARK_KINDS[name].diameterMm / 2), `${name} spreads by ${wider}`);
      }
      sizes = radii;
      for (const [mark, share] of before) {
        const grown: number | undefined = now.get(mark);
        assert.ok(grown !== undefined && grown >= share, `${name} lost ${mark} at ${amount}`);
      }
      // A hundredth of the amount is a tenth of the fade, so no mark jumps.
      if (amount === 0.31)
        for (const [mark, share] of now)
          assert.ok(share - (before.get(mark) ?? 0) <= 0.1 + 1e-6, `${name} jumps by ${share}`);
      assert.ok(now.size >= before.size);
      before = now;
    }
    assert.ok(before.size > 0, name);
  }
});

test("a port-wine stain spreads to its whole size with the amount", (): void => {
  const on: ISheet = sheet(600);
  const kind: IHumanSkinMarkKind = HUMAN_SKIN_MARK_KINDS.portWine;
  for (const sizeMm of [undefined, 40]) {
    const widest = (amount: number): number =>
      lower(on, { portWine: { amount, ...(sizeMm === undefined ? {} : { sizeMm }) } })[0]!.diameterMm;
    const whole: number = sizeMm ?? kind.diameterMm;
    assert.equal(widest(1), whole);
    assert.ok(nclose(widest(1e-9), kind.onset! * whole, 1e-6));
    // Half of the amount lies half way between both.
    assert.ok(nclose(widest(0.5), (widest(1e-9) + whole) / 2, 1e-6));
    // A mild stain covers less than a quarter of the skin that a severe one covers.
    const ratio: number = widest(0.25) / whole;
    assert.ok(ratio * ratio < 0.25);
  }
});

test("marks of one kind that meet make one patch of one depth", (): void => {
  const on: ISheet = sheet(100);
  const marks: IHumanSkinMarks = prepare(on, [field(on, {
    population: { type: "ranked", count: 12 }, diameterMm: 40, spread: 1.5, fade: 0, contrast: 0.6, irregularity: 0.4,
  })], 0);
  const { centre, count, radiusMm }: IHumanSkinMarkTable = marks.tables[0]!;
  let met: number = 0;
  let bare: number = 0;
  for (let x: number = 0.5; x < 100; ++x)
    for (let y: number = 0.5; y < 100; ++y) {
      const [cover]: number[] = read(on, marks, x, y);
      // Marks that reach here with their whole inner disc.
      const over: number = Array.from({ length: count }, (_: unknown, m: number): number =>
        Number(AutoMovieGeometryMath.hypot(1000 * centre[3 * m]! - x, 1000 * centre[3 * m + 1]! - y) < 0.59 * radiusMm[m]!),
      ).reduce((sum: number, one: number): number => sum + one, 0);
      assert.ok(cover === 0 || nclose(cover!, 0.6, 1e-12), `${cover} at ${x}, ${y}`);
      if (over > 0) assert.ok(cover! > 0);
      if (over > 1) ++met;
      if (cover === 0) ++bare;
    }
  assert.ok(met > 100 && bare > 100, `${met} met, ${bare} bare`);
  // A port-wine stain has one depth at every amount, also while a further mark comes in.
  for (const amount of [0.01, 0.3, 0.55, 1])
    assert.ok(prepare(sheet(600), lower(sheet(600), { portWine: { amount, sites: { cheeks: 1 } } })).tables[0]!
      .share.every((value: number): boolean => value === 1), String(amount));
});

test("a seed fixes a kind's pattern whatever else is asked for", (): void => {
  const on: ISheet = sheet(300);
  const asked: IAutoMovieHumanSkinMark = { amount: 0.6, sites: { cheeks: 1 } };
  const everything: IAutoMovieHumanSkinMarks = Object.fromEntries(
    NAMES.map((name: IName): [string, IAutoMovieHumanSkinMark] => [name, asked]),
  );
  const all: IHumanSkinMarks = prepare(on, lower(on, everything, 7));
  const drawn: string[] = [];
  NAMES.forEach((name: IName, f: number): void => {
    const own: string = JSON.stringify([...shares(all.tables[f]!)]);
    drawn.push(own);
    assert.equal(own, JSON.stringify([...shares(prepare(on, lower(on, { [name]: asked }, 7)).tables[0]!)]), name);
    // The kind's own seed stands in for the seed of the skin.
    assert.equal(own, JSON.stringify([...shares(prepare(on, lower(on, { [name]: { ...asked, seed: 7 } }, 3)).tables[0]!)]));
    assert.notEqual(own, JSON.stringify([...shares(prepare(on, lower(on, { [name]: asked }, 8)).tables[0]!)]));
    // Size and contrast leave every place and share alone.
    const other: IHumanSkinMarkTable = prepare(on, lower(on, { [name]: { ...asked, sizeMm: 9, contrast: 0.3 } }, 7)).tables[0]!;
    assert.deepEqual(other.centre, all.tables[f]!.centre);
    assert.deepEqual(other.share, all.tables[f]!.share);
    assert.ok(Math.max(...other.radiusMm) <= 4.5);
  });
  assert.equal(new Set(drawn).size, NAMES.length, "two kinds share a pattern");
});

test("the amount scales a density and fills a ranked count one by one", (): void => {
  // 100 cm^2 at 0.8 per cm^2 and half the amount expect 40 marks. A mean of 200
  // seeds lies within four standard errors, sqrt(40 / 200).
  const on: ISheet = sheet(100);
  const seeds: number = 200;
  let total: number = 0;
  for (let seed: number = 0; seed < seeds; ++seed) {
    total += prepare(on, [field(on, { seed, amount: 0.5, population: { type: "density", perSquareCm: 0.8 } })]).tables[0]!.count;
    if (seed >= 20) continue;
    for (const [amount, count] of [[0.001, 1], [0.1, 1], [0.11, 2], [0.5, 5], [1, 10]] as const)
      assert.equal(
        prepare(on, [field(on, { seed, amount, population: { type: "ranked", count: 10 } })]).tables[0]!.count, count,
        `${amount} of ten`,
      );
  }
  assert.ok(nclose(total / seeds, 40, 4 * Math.sqrt(40 / seeds)), `mean ${total / seeds}`);
  // Two centimetres of one triangle draw several marks from one number.
  const coarse: ISheet = sheet(100, 100, 1);
  let half: number = 0;
  for (let seed: number = 0; seed < seeds; ++seed)
    half += prepare(coarse, [field(coarse, { seed, amount: 0.5, population: { type: "density", perSquareCm: 0.8 } })]).tables[0]!.count;
  assert.ok(nclose(half / seeds, 40, 4 * Math.sqrt(40 / seeds)), `coarse mean ${half / seeds}`);
  // No eligible skin can hold a count.
  assert.equal(prepare(on, [field(on, {
    population: { type: "ranked", count: 10 }, weights: new Float64Array(441),
  })]).tables[0]!.count, 0);
});

test("another body shape keeps nearly the whole pattern", (): void => {
  // Stretching the sheet by a tenth changes each triangle's own mean by a tenth,
  // so at most about that share of the marks may come.
  const populations: readonly IHumanSkinMarkField["population"][] = [
    { type: "density", perSquareCm: 1 }, { type: "ranked", count: 100 },
  ];
  for (const population of populations) {
    const [slim, broad]: Set<string>[] = [sheet(200), sheet(220, 200)].map((on: ISheet): Set<string> =>
      new Set(shares(prepare(on, [field(on, { population, amount: 0.5 })]).tables[0]!).keys()));
    const kept: number = [...slim!].filter((mark: string): boolean => broad!.has(mark)).length;
    assert.ok(kept / slim!.size > 0.85, `${population.type} keeps ${kept} of ${slim!.size}`);
  }
});

test("a blurred mark keeps its pigment and an uneven one its bounds", (): void => {
  const on: ISheet = sheet(60);
  const lone: Partial<IHumanSkinMarkField> = {
    population: { type: "ranked", count: 1 }, amount: 1, spread: 1, diameterMm: 12, fade: 0,
  };
  let seed: number = 0;
  for (; ; ++seed) {
    const [x, y]: Float64Array = prepare(on, [field(on, { ...lone, seed })]).tables[0]!.centre;
    if (Math.max(Math.abs(1000 * x! - 30), Math.abs(1000 * y! - 30)) < 12) break;
  }
  function scan(changes: Partial<IHumanSkinMarkField>): [number, number, number][] {
    const marks: IHumanSkinMarks = prepare(on, [field(on, { ...lone, ...changes, seed })]);
    const centre: Float64Array = marks.tables[0]!.centre;
    const out: [number, number, number][] = [];
    for (let a: number = -14.9; a < 15; a += 0.2)
      for (let b: number = -14.9; b < 15; b += 0.2)
        out.push([a, b, read(on, marks, 1000 * centre[0]! + a, 1000 * centre[1]! + b)[0]!]);
    return out;
  }
  function pigment(samples: readonly [number, number, number][]): number {
    return samples.reduce((sum: number, [, , cover]: [number, number, number]): number => sum + 0.04 * cover, 0);
  }
  const area: number = Math.PI * 36;
  const blurred: [number, number, number][] = scan({ softness: 0.8 });
  assert.ok(nclose(pigment(blurred), area, 0.02 * area), `${pigment(blurred)} of ${area}`);
  const partial: number = blurred.filter(([, , cover]: [number, number, number]): boolean => cover > 0.05 && cover < 0.95).length;
  assert.ok(partial > 0.5 * blurred.filter(([, , cover]: [number, number, number]): boolean => cover > 0.05).length);
  // An outline shifted by at most 0.4 of the radius fills 3.6 mm and ends at 8.4 mm.
  let inside: number = 0;
  let outside: number = 0;
  for (const [a, b, cover] of scan({ irregularity: 0.4 })) {
    const distance: number = AutoMovieGeometryMath.hypot(a, b);
    if (distance < 3.4) assert.equal(cover, 1);
    if (distance > 8.6) assert.equal(cover, 0);
    if (distance < 5.8 && cover < 0.5) ++inside;
    if (distance > 6.2 && cover > 0.5) ++outside;
  }
  assert.ok(inside + outside > 100, `uneven at ${inside} and ${outside} samples`);
});

test("the outline noise stays within one and is not constant", (): void => {
  let least: number = 0;
  let most: number = 0;
  for (let i: number = 0; i < 20000; ++i) {
    const value: number = rippleHumanSkinMark(0.37 * i, 0.61 * (i % 97), -0.23 * (i % 53));
    least = Math.min(least, value);
    most = Math.max(most, value);
  }
  assert.ok(least >= -1 && most <= 1 && least < -0.6 && most > 0.6, `${least} ${most}`);
});

test("marks keep off closed skin and only pits raise the surface", (): void => {
  const on: ISheet = sheet(100);
  const closed: Uint8Array = Uint8Array.from({ length: 800 }, (_: unknown, t: number): number => Number(t % 40 < 20));
  const marks: IHumanSkinMarks = prepare(on, lower(on, {
    scar: { amount: 1, sites: { cheeks: 1 } }, lentigo: { amount: 1, sites: { cheeks: 1 } },
  }, 0, closed));
  assert.ok(marks.tables.every((table: IHumanSkinMarkTable): boolean =>
    table.count > 0 && table.triangle.every((t: number): boolean => closed[t] === 0)));
  for (let t: number = 0; t < 800; ++t)
    if (closed[t] === 1) assert.ok(!marks.hasMarks(t) && marks.raised![t] === 0);
  assert.ok(marks.raised!.some((flag: number): boolean => flag === 1));
  assert.equal(prepare(on, lower(on, { lentigo: { amount: 1, sites: { cheeks: 1 } } })).raised, null);
});

test("the table of kinds is well formed", (): void => {
  const streams: Set<number> = new Set();
  for (const name of NAMES) {
    const kind: IHumanSkinMarkKind = HUMAN_SKIN_MARK_KINDS[name];
    assert.ok(Number.isInteger(kind.stream) && kind.stream > 0 && kind.stream < 256, name);
    streams.add(kind.stream);
    assert.ok(kind.spread >= 1 && kind.variation >= 0 && kind.variation < 1, name);
    assert.ok(kind.softness >= 0 && kind.softness <= 1 && kind.irregularity >= 0 && kind.irregularity < 1, name);
    assert.ok(kind.diameterMm >= 0.5 && kind.diameterMm <= 200, name);
    assert.ok(kind.onset === undefined || (kind.onset > 0 && kind.onset < 1), name);
    assert.ok(Object.values(kind.sites).some((share: number): boolean => share === 1), `${name} has a fullest place`);
    if (kind.population.type === "ranked") assert.ok(Number.isInteger(kind.population.count));
  }
  assert.equal(streams.size, NAMES.length);
});

test("an own kind that states nothing lies on any skin", (): void => {
  const asked: IAutoMovieHumanSkinSites[] = [];
  listHumanSkinMarkLayers({ marks: { own: [{ amount: 1 }], mole: { amount: 1 } } }, (places): number[] => {
    asked.push(places);
    return [];
  }, (): [] => []);
  assert.equal(asked.length, 2);
  for (const places of asked) assert.ok(Object.values(places).every((share: number): boolean => share === 1));
});

test("a mark stands where it is put, and a line runs from one place to another", (): void => {
  const on: ISheet = sheet(100);
  const toward = { x: 0, y: 0, z: 1 };
  const layers: IHumanSkinMarkLayer[] = lower(on, {
    mole: { amount: 0, placed: [{ at: { joint: "one", toward }, sizeMm: 4 }] },
    own: [{ amount: 0, melanin: -0.02, heightMm: -0.2, edge: 0, uneven: 0, placed: [
      { at: { joint: "one", toward }, to: { joint: "one", until: "two", along: 1, toward }, sizeMm: 2 },
    ] }],
  });
  assert.deepEqual(layers.map(({ name }): string => name), ["mole.placed", "own[0].placed"]);
  const marks: IHumanSkinMarks = prepare(on, layers, 0);
  const [mole, scar]: readonly IHumanSkinMarkTable[] = marks.tables;
  assert.equal(mole!.count, 1);
  assert.ok(nclose(mole!.centre[0]!, 0.05, 1e-12) && nclose(mole!.centre[1]!, 0.05, 1e-12));
  assert.equal(read(on, marks, 50, 50)[0], 1);
  assert.equal(read(on, marks, 50, 53)[0], 0);
  // 40 mm long, 2 mm wide and pitted.
  for (let x: number = 50; x <= 90; x += 0.5) assert.equal(read(on, marks, x, 50.8)[1], 1, String(x));
  for (const [x, y] of [[48.8, 50], [91.2, 50], [70, 51.2]] as const) assert.equal(read(on, marks, x, y)[1], 0);
  assert.ok(marks.raised!.some((flag: number): boolean => flag === 1));
  assert.ok(nclose(Math.max(...scar!.centre.filter((_: number, i: number): boolean => i % 3 === 0)), 0.09, 1e-12));
  // Neither a missing joint nor a ray into the open puts a mark anywhere.
  misses.length = 0;
  const none: IHumanSkinMarkLayer[] = lower(on, {
    mole: { amount: 0, placed: [{ at: { joint: "three", toward } }, { at: { joint: "one", toward: { x: 0, y: 0, z: -1 } } }] },
  });
  assert.equal(misses.length, 2);
  assert.equal(prepare(on, none).tables[0]!.count, 0);
});

test("castHumanSkinMarks traverses only grid cells along each ray instead of scanning all triangles", (): void => {
  const on: ISheet = sheet(100, 100, 20);
  const triangleCount: number = on.mesh.indices.length / 3;
  let cornerReads: number = 0;
  const corners: ArrayLike<number> = new Proxy(on.mesh.indices, {
    get(target: readonly number[], key: string | symbol): unknown {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++cornerReads;
      return Reflect.get(target, key) as unknown;
    },
  });
  const toward = { x: 0, y: 0, z: 1 };
  const result: readonly IHumanPlacedSkinMark[] = castHumanSkinMarks({
    positions: on.mesh.positions,
    corners,
    bones: BONES,
    closed: new Uint8Array(triangleCount),
  }, [{ at: { joint: "one", toward }, to: { joint: "one", until: "two", along: 1, toward }, sizeMm: 2 }], 2, (): void => {
    assert.fail("unexpected miss");
  });
  // 40 mm line at 2 mm diameter casts 81 rays across 800 triangles.
  // Brute force would read 81 * 800 * 3 = 194,400 corner entries; the 3D grid reads ~6 per triangle at build plus a handful per ray.
  assert.equal(result.length, 81);
  assert.ok(
    cornerReads < 15 * triangleCount,
    `expected grid DDA ray traversal to stay far below brute-force scan, got ${cornerReads} reads for ${triangleCount} triangles`,
  );
});
