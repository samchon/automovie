import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanRim } from "../skin-net/IHumanRim";
import { createHumanLipSheets } from "../test/skin-rig/createHumanLipSheets";
import { HUMAN_LIP_CLOSURE } from "./HUMAN_LIP_CLOSURE";
import type { IHumanLipSeal } from "./IHumanLipSeal";
import { prepareHumanLipSegments } from "./prepareHumanLipSegments";
import { prepareHumanLipSeal } from "./prepareHumanLipSeal";
import { readHumanMouthRimSides } from "./readHumanMouthRimSides";

type Sheets = ReturnType<typeof createHumanLipSheets>;

/** How far each lip's motion runs, metres. Its first three rows are the red. */
const LIP: { red: number; reach: number } = { red: 0.005, reach: 0.015 };

function sealOf(sheets: Sheets, lining: Uint8Array = new Uint8Array(sheets.count)): IHumanLipSeal {
  const seal: IHumanLipSeal | null = prepareHumanLipSeal({ ...sheets, lining, upper: LIP, lower: LIP });
  assert.ok(seal);
  return seal;
}

/** The skin after one of the seal's motions, and each vertex's shift up. */
function moved(seal: IHumanLipSeal, posed: readonly number[], motion: "part" | "close"): {
  skin: number[];
  up: (v: number) => number;
} {
  const out: Float64Array = new Float64Array(3 * seal.vertices.length);
  seal[motion](posed, out);
  const skin: number[] = [...posed];
  seal.vertices.forEach((v: number, i: number): void => {
    for (let axis: number = 0; axis < 3; ++axis) skin[3 * v + axis]! += out[3 * i + axis]!;
  });
  return { skin, up: (v: number): number => skin[3 * v + 1]! - posed[3 * v + 1]! };
}

/** The same sheets with the lower lip raised between the middle and one corner. */
function raised({ positions, lower }: Sheets, height: number): number[] {
  const first: number = 3 * lower;
  return positions.map((value: number, i: number): number =>
    i >= first && i % 3 === 1 ? value + height * Math.max(0, AutoMovieGeometryMath.sin(Math.PI * positions[i + 1]! / 0.025)) : value);
}

describe("prepareHumanLipSeal", (): void => {
  test("an unequal rim closes at the inherited fraction even when the posed edge folds back", () => {
    // Rows 1 and 3 coincide. The upper path has two extra physical
    // samples. Vertex 6 fans the lining behind both walls.
    const positions = [
      0, 0, -0.01, 0, 0, 0, 0, 0, 0.01, 0, 0, 0,
      0, 0, -0.005, 0, 0, -0.0075, -0.01, 0, 0,
      0, 0, 0.005,
    ];
    const indices = [0, 5, 6, 5, 4, 6, 4, 1, 6, 1, 2, 6, 2, 7, 6, 7, 3, 6, 3, 0, 6];
    const coordinates = new Float64Array(positions.length);
    coordinates[18] = 1;
    let materialRim: IHumanRim | undefined;
    const rimSides = readHumanMouthRimSides(indices, coordinates, ["lips", "mouth.sac"], positions, [], {
      rims: { lip: [Int32Array.of(0, 1, 2), Int32Array.of(0, 3, 2)] },
      splits: [Int32Array.of(1, 4, 0), Int32Array.of(4, 5, 0), Int32Array.of(3, 7, 2)],
    }, (rim) => { materialRim = rim; });
    assert.ok(materialRim);
    assert.deepEqual([...rimSides], [1, 1, 1, -1, 1, 1, 0, -1]);
    const seal = prepareHumanLipSeal({
      positions, indices, rimSides, materialRim, lining: new Uint8Array(8), upper: LIP, lower: LIP,
    });
    assert.ok(seal);
    const posed = positions.slice();
    posed[15] = 0.002;
    posed[17] = 0.004;
    posed[4] = 0.003;
    const { skin } = moved(seal, posed, "close");
    for (let k = 0; k < 3; ++k)
      assert.ok(Math.abs(skin[15 + k]! - (0.75 * skin[k]! + 0.25 * skin[3 + k]!)) < 1e-15);
  });
  test.each([16, 32])("walks local folds without revisiting distant segments at %i stations", (n) => {
    const straight = Array.from({ length: n }, (_, i) => i);
    const folded = straight.slice();
    folded[n / 2 + 1] = n / 2 - 1;
    const vertical = straight.slice();
    vertical[n / 2] = n / 2 - 1;
    for (const stations of [straight, folded, vertical, straight]) {
      let reads = 0;
      const index = prepareHumanLipSegments(new Proxy(stations, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key);
        },
      }));
      for (let pass = 0; pass < 2; ++pass) {
        index.restart();
        for (let z = 0; z < n; ++z) {
          const brute: number[] = [];
          for (let k = 1; k < n; ++k) {
            const a = stations[k - 1]!;
            const b = stations[k]!;
            if (Math.min(a, b) <= z && z <= Math.max(a, b)) brute.push(k);
          }
          assert.deepEqual(index.at(z), brute);
        }
      }
      // Includes preparation, two walks and the extra entries at a fold.
      // Restarting every segment at every event would cost 4*n*(n-1).
      assert.ok(reads <= 24 * n, JSON.stringify({ n, reads }));
    }
  });

  test.each([16, 32])("Check lip separation at changes of the nearest folded rim segment among %i stations", (n) => {
    const positions = Array.from({ length: 2 * n }, (_, i) => [
      0, i < n ? 0.001 : 0, (i % n) / 1000,
    ]).flat();
    const seal = prepareHumanLipSeal({
      upper: LIP, lower: LIP, positions, indices: [], lining: new Uint8Array(n * 2),
      rimSides: new Int8Array(n * 2).fill(1).fill(-1, n),
    });
    assert.ok(seal);
    const start = n / 2;
    const checks: number[] = [];
    for (const direction of [1, -1]) {
      const flat = positions.slice();
      for (let i = 0; i < n; ++i) flat[3 * i + 1] = -0.001;
      for (let i = 0; i < 2 * n; ++i) flat[3 * i + 2]! *= direction;
      const fold = flat.slice();
      fold[3 * (start + 1) + 1] = -0.002;
      fold[3 * (start + 2) + 1] = -0.002;
      fold[3 * (start + 2) + 2] = fold[3 * start + 2]!;
      fold[3 * (start + 3) + 2] = fold[3 * (start + 1) + 2]!;
      // Across the turn the three positive gaps in mm are 1+t, 2
      // and 2-t. Their minimum is greatest at the tie t=1/2.
      for (const pose of [flat, fold, flat]) {
        let reads = 0;
        checks.push(seal.crossing(new Proxy(pose, {
          get(target, key) {
            if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
            return Reflect.get(target, key);
          },
        })));
        assert.equal(reads, 6 * n);
      }
      // The independent 3D envelope also sees both deep vertices.
      assert.equal(seal.separation(fold), 0.002);
    }
    nearGaps(checks, [1, 1.5, 1, 1, 1.5, 1]);
    function nearGaps(values: number[], millimetres: number[]): void {
      values.forEach((gap, i) => assert.ok(
        Math.abs(gap * 1000 - millimetres[i]!) < 1e-12, JSON.stringify(values),
      ));
    }
  });

  describe("Reject single sided lip masks early and share repeated face adjacency", () => {
    test.each([16, 32])("rejects %i single-sided rim sites before sorting or reading the face", (count) => {
      const work = { sides: 0, coordinates: 0 };
      const sides = new Int8Array(count).fill(1);
      const positions = Array.from({ length: count }, (_, i) => [0, 0, 0.001 * (count - i)]).flat();
      const read = () => prepareHumanLipSeal({
        upper: LIP, lower: LIP, indices: [], lining: new Uint8Array(count),
        positions: new Proxy(positions, {
          get(target, key) {
            if (typeof key === "string" && /^\d+$/u.test(key)) ++work.coordinates;
            return Reflect.get(target, key);
          },
        }),
        rimSides: new Proxy(sides, {
          get(target, key) {
            if (typeof key === "string" && /^\d+$/u.test(key)) ++work.sides;
            return Reflect.get(target, key);
          },
        }),
      });
      assert.equal(read(), null);
      const idle = { ...work };
      sides.fill(-1, count / 2);
      const active = read();
      assert.ok(active && work.coordinates > idle.coordinates);
      assert.deepEqual(active.edges, [
        ...Array.from({ length: count / 2 }, (_, i) => count / 2 - i - 1),
        ...Array.from({ length: count / 2 }, (_, i) => count - i - 1),
      ]);
      sides.fill(-1);
      work.sides = 0;
      work.coordinates = 0;
      assert.equal(read(), null);
      const expected = { sides: count, coordinates: 0 };
      assert.deepEqual({ idle, work }, { idle: expected, work: expected });
    });

    test.each([16, 32])("does not rescan %i disconnected triangles or repeated lip faces", (count) => {
      const sheets = createHumanLipSheets();
      const reference = sealOf(sheets);
      const rimSides = new Int8Array(sheets.count + 3 * count);
      rimSides.set(sheets.rimSides);
      const far = Array.from({ length: 3 * count }, (_, i) => sheets.count + i);
      const coordinates = [...sheets.positions, ...far.flatMap((v) => [1, 0.001 * v, 0])];
      const posed = [...raised(sheets, 0.003), ...coordinates.slice(sheets.positions.length)];
      const run = (indices: number[]) => {
        const work = { local: 0, remote: 0, lining: 0 };
        const seal = prepareHumanLipSeal({
          upper: LIP, lower: LIP, rimSides, indices,
          positions: new Proxy(coordinates, {
            get(target, key) {
              if (typeof key === "string" && /^\d+$/u.test(key))
                ++work[Number(key) < sheets.positions.length ? "local" : "remote"];
              return Reflect.get(target, key);
            },
          }),
          lining: new Proxy(new Uint8Array(rimSides.length), {
            get(target, key) {
              if (typeof key === "string" && /^\d+$/u.test(key)) ++work.lining;
              return Reflect.get(target, key);
            },
          }),
        });
        assert.ok(seal);
        const preparation = { ...work };
        assert.deepEqual(seal.edges, reference.edges);
        assert.deepEqual(seal.vertices, reference.vertices);
        for (const motion of ["part", "close"] as const)
          assert.deepEqual(moved(seal, posed, motion).skin, moved(reference, posed, motion).skin);
        return preparation;
      };
      const faces = [...sheets.indices, ...far];
      const once = run(faces);
      const twice = run([...faces, ...faces]);
      assert.deepEqual({ once, twice }, {
        once: { local: once.local, remote: far.length, lining: sheets.count },
        twice: { local: once.local, remote: far.length, lining: sheets.count },
      });
    });
  });

  test("reads each index once while keeping whole faces in winding order near the lips", () => {
    const sheets = createHumanLipSheets();
    const reference = sealOf(sheets);
    const v = sheets.count;
    const corner = sheets.at(1, 0, 10);
    // One nearby corner at each possible offset, then a remote face.
    // The extra edges exceed twice the reach, so no shift can change.
    const extra = Array.from({ length: 9 }, (_, i) => [4 * LIP.reach, i * 0.001, (i % 2) * 0.001]).flat();
    const indices = [...sheets.indices,
      corner, v, v + 1, v + 2, corner, v + 3, v + 4, v + 5, corner, v + 6, v + 7, v + 8,
    ];
    const reads = new Uint32Array(indices.length);
    const visited = new Set<number>();
    const rimSides = new Int8Array(v + 9);
    rimSides.set(sheets.rimSides);
    const seal = prepareHumanLipSeal({
      positions: [...sheets.positions, ...extra], rimSides, upper: LIP, lower: LIP,
      indices: new Proxy(indices, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads[Number(key)]!;
          return Reflect.get(target, key);
        },
      }),
      // The wall search reads the lining of each linked vertex in order.
      lining: new Proxy(new Uint8Array(rimSides.length), {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key) && Number(key) >= v) visited.add(Number(key));
          return Reflect.get(target, key);
        },
      }),
    });
    assert.ok(seal);
    assert.deepEqual(reads, new Uint32Array(indices.length).fill(1));
    assert.deepEqual([...visited], [v, v + 1, v + 2, v + 3, v + 4, v + 5]);
    assert.deepEqual(seal.vertices, reference.vertices);
    assert.deepEqual(seal.edges, reference.edges);
    const posed = [...raised(sheets, 0.003), ...extra];
    for (const motion of ["part", "close"] as const)
      assert.deepEqual(moved(seal, posed, motion).skin, moved(reference, posed, motion).skin);
  });

  test.each([8, 16])("reads both rims once for a crossing at a lower-only station among %i intervals", (intervals) => {
    const positions = [0, 0, -0.01, 0, 0, 0.01];
    for (let n = 0; n <= intervals; ++n)
      positions.push(0, n === intervals / 2 ? 0.001 : -0.001, 0.02 * n / intervals - 0.01);
    const seal = prepareHumanLipSeal({
      positions, indices: [0, 1, 2, 1, 2, 3], upper: LIP, lower: LIP,
      rimSides: new Int8Array(intervals + 3).fill(-1).fill(1, 0, 2),
      lining: new Uint8Array(intervals + 3).fill(2, 0, 1),
    });
    assert.ok(seal);
    assert.ok(!seal.vertices.includes(0));
    let reads = 0;
    const posed = new Proxy(positions, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    assert.equal(seal.crossing(posed), 0.001);
    assert.equal(reads, positions.length);
    const mirror = positions.map((value, i) => i % 3 === 2 ? -value : value);
    assert.equal(seal.crossing(mirror), 0.001);
    assert.equal(seal.separation(mirror), 0.001);
    const folded = [...positions];
    // The lower edge doubles back over the middle. Three segments there
    // stand at -1, +0.5 and -1 mm. The closest one decides contact.
    for (let i = 0; i <= intervals; ++i) {
      const offset = 3 * (i + 2);
      folded[offset + 1] = i === 2 || i === 3 ? 0.0005 : -0.001;
      folded[offset + 2] = [-0.01, 0.008, 0.007, -0.007, -0.008][i] ?? 0.01;
    }
    assert.equal(seal.crossing(folded), 0.0005);
    const vertical = [...positions];
    vertical[5] = vertical[2]!;
    assert.equal(seal.crossing(vertical), 0);
    assert.equal(seal.crossing(positions), 0.001);
  });

  test("lays the edges on each other from corner to corner", (): void => {
    const sheets: Sheets = createHumanLipSheets();
    const { skin, up } = moved(sealOf(sheets), sheets.positions, "close");
    for (let column: number = 0; column < sheets.columns; ++column) {
      const [upper, lower]: [number, number] = [sheets.at(1, 0, column), sheets.at(-1, 0, column)];
      assert.ok(Math.abs(skin[3 * upper + 1]! - skin[3 * lower + 1]!) < 1e-12, `column ${column}`);
    }
    // The lower lip makes the longer way.
    assert.ok(Math.abs(-up(sheets.at(1, 0, 10)) - 0.002 * HUMAN_LIP_CLOSURE.upper) < 1e-12);
  });

  test("parts crossed lips to contact and leaves places apart as they are", (): void => {
    const sheets: Sheets = createHumanLipSheets();
    const seal: IHumanLipSeal = sealOf(sheets);
    const posed: number[] = raised(sheets, 0.003);
    assert.equal(seal.crossing(sheets.positions), 0);
    // Half way to the corner the opening at rest is 1.5 mm. Nearer to it the lips cross more.
    assert.ok(seal.crossing(posed) > 0.0015);
    const { skin, up } = moved(seal, posed, "part");
    assert.ok(seal.crossing(skin) < 1e-12);
    assert.ok(up(sheets.at(1, 0, 15)) > 0 && up(sheets.at(-1, 0, 15)) < 0);
    // The other half stays open.
    for (const side of [1, -1] as const)
      for (const column of [3, 6, 10]) assert.equal(up(sheets.at(side, 0, column)), 0);
  });

  test("moves the red whole, fades below it and holds the lining that is bound", (): void => {
    const sheets: Sheets = createHumanLipSheets();
    const { up } = moved(sealOf(sheets), sheets.positions, "close");
    let last: number = Infinity;
    for (let row: number = 0; row < sheets.rows; ++row) {
      const shift: number = up(sheets.at(-1, row, 10));
      assert.ok(shift <= last && shift >= 0, `row ${row}`);
      last = shift;
    }
    assert.equal(last, 0);
    for (const row of [1, 2]) assert.ok(up(sheets.at(-1, row, 10)) > 0.98 * up(sheets.at(-1, 0, 10)), `row ${row}`);
    // The lower sheet lines the mouth, and its fourth row lies on the bone.
    const lining: Uint8Array = new Uint8Array(sheets.count);
    lining.fill(1, sheets.lower);
    for (let column: number = 0; column < sheets.columns; ++column) lining[sheets.at(-1, 3, column)] = 2;
    const held: ReturnType<typeof moved> = moved(sealOf(sheets, lining), sheets.positions, "close");
    assert.equal(held.up(sheets.at(-1, 3, 10)), 0);
    assert.ok(held.up(sheets.at(-1, 1, 10)) > 0 && held.up(sheets.at(-1, 1, 10)) < 0.9 * held.up(sheets.at(-1, 0, 10)));
  });

  test("keeps an edge's small waves out of the skin away from it", (): void => {
    // The lower edge waves by 0.4 mm from column to column.
    const sheets: Sheets = createHumanLipSheets((z: number, side: 1 | -1): number =>
      0.002 + (side < 0 && Math.round(z / 0.0025) % 2 === 0 ? 0.0004 : 0));
    const { up } = moved(sealOf(sheets), sheets.positions, "close");
    /** Mean step between neighbouring columns of the lower lip over the row's own shift. */
    const roughness = (row: number): number => {
      let sum: number = 0;
      for (let column: number = 6; column < 14; ++column)
        sum += Math.abs(up(sheets.at(-1, row, column)) - up(sheets.at(-1, row, column + 1)));
      return sum / 8 / up(sheets.at(-1, row, 10));
    };
    assert.ok(roughness(0) > 0.05);
    assert.ok(roughness(4) < roughness(0) / 5, `${roughness(4)} of ${roughness(0)}`);
  });

  test("brings a lip that is set back forward again, and less so into the corners", (): void => {
    const sheets: Sheets = createHumanLipSheets();
    const first: number = 3 * sheets.lower;
    const posed: number[] = sheets.positions.map((value: number, i: number): number =>
      i >= first && i % 3 === 0 ? value - 0.003 : value);
    const { skin } = moved(sealOf(sheets), posed, "close");
    const forward = (side: 1 | -1, column: number): number => {
      const x: number = 3 * sheets.at(side, 0, column);
      return skin[x]! - posed[x]!;
    };
    assert.ok(Math.abs(forward(-1, 10) - 0.003 * (1 - HUMAN_LIP_CLOSURE.upper)) < 1e-12, `${forward(-1, 10)}`);
    assert.ok(Math.abs(forward(1, 10) + 0.003 * HUMAN_LIP_CLOSURE.upper) < 1e-12, `${forward(1, 10)}`);
    for (const corner of [0, sheets.columns - 1])
      assert.ok(Math.abs(forward(-1, corner)) < forward(-1, 10) / 4, `${forward(-1, corner)} in a corner`);
  });

  test("brings lips with a resting sagittal overjet into 3D contact from corner to corner", (): void => {
    const sheets: Sheets = createHumanLipSheets();
    // Give the upper lip a realistic 2 mm forward overjet tapering smoothly to the corners.
    const overjet: number[] = sheets.positions.map((value: number, i: number): number => {
      if (i % 3 !== 0 || i >= 3 * sheets.lower) return value;
      const z: number = sheets.positions[i + 2]!;
      const u: number = z / 0.025;
      return value + 0.002 * (1 - u * u);
    });
    const seal: IHumanLipSeal = sealOf({ ...sheets, positions: overjet });
    assert.ok(seal.separation(overjet) > 0.002);
    const { skin } = moved(seal, overjet, "close");
    assert.ok(seal.separation(skin) < 1e-12, `residual separation ${seal.separation(skin)}`);
  });

  test("scales dense seam smoothing proportionally with mouth size and leaves coarse sheets untouched", (): void => {
    /** Build a flat lip sheet pair with configurable column count and uniform scale. */
    function denseSheets(columns: number, scale: number): {
      positions: number[];
      indices: number[];
      rimSides: Int8Array;
      lining: Uint8Array;
      at: (side: 1 | -1, row: number, col: number) => number;
    } {
      const rows: number = 6;
      const lower: number = rows * columns;
      const isCorner = (row: number, col: number): boolean => row === 0 && col % (columns - 1) === 0;
      const at = (side: 1 | -1, row: number, col: number): number =>
        side > 0 || isCorner(row, col)
          ? row * columns + col
          : lower + row * columns + col - (row === 0 ? 1 : 2);
      const positions: number[] = [];
      const indices: number[] = [];
      const halfSpan: number = 0.025 * scale;
      const stepZ: number = (2 * halfSpan) / (columns - 1);
      const stepY: number = 0.002 * scale;
      const midCol: number = (columns - 1) >> 1;
      for (const side of [1, -1] as const)
        for (let row: number = 0; row < rows; ++row)
          for (let col: number = 0; col < columns; ++col) {
            const z: number = -halfSpan + stepZ * col;
            const u: number = z / halfSpan;
            const arch: number = col === 0 || col === columns - 1 ? 0 : 0.001 * scale * (1 - u * u);
            // Add a single-vertex sawtooth spike at the midline on the upper rim.
            const spike: number = side > 0 && row === 0 && col === midCol ? 0.0005 * scale : 0;
            if (side > 0 || !isCorner(row, col))
              positions.push(0, side * (arch + stepY * row) + spike, z);
            if (row === 0 || col === 0) continue;
            const [a, b, c, d]: number[] = [
              at(side, row - 1, col - 1), at(side, row - 1, col), at(side, row, col), at(side, row, col - 1),
            ];
            indices.push(a!, b!, c!, a!, c!, d!);
          }
      const count: number = positions.length / 3;
      const rimSides: Int8Array = new Int8Array(count);
      for (let col: number = 0; col < columns; ++col) {
        rimSides[at(-1, 0, col)] = -1;
        rimSides[at(1, 0, col)] = 1;
      }
      return { positions, indices, rimSides, lining: new Uint8Array(count), at };
    }

    const scale: number = 0.6;
    const adult = denseSheets(121, 1);
    const child = denseSheets(121, scale);
    const adultSeal: IHumanLipSeal | null = prepareHumanLipSeal({
      ...adult,
      upper: LIP,
      lower: LIP,
    });
    const childSeal: IHumanLipSeal | null = prepareHumanLipSeal({
      ...child,
      upper: { red: LIP.red * scale, reach: LIP.reach * scale },
      lower: { red: LIP.red * scale, reach: LIP.reach * scale },
    });
    assert.ok(adultSeal && childSeal);
    const adultClosed = moved(adultSeal, adult.positions, "close").skin;
    const childClosed = moved(childSeal, child.positions, "close").skin;
    // Scale invariance: child seam matches 0.6 * adult seam across every vertex.
    for (let i: number = 0; i < adultClosed.length; ++i)
      assert.ok(
        Math.abs(childClosed[i]! - scale * adultClosed[i]!) < 1e-12,
        `scale mismatch at coord ${i}: ${childClosed[i]} vs ${scale * adultClosed[i]!}`,
      );
    // Single-vertex sawtooth is actually smoothed (attenuated below half its raw seam jump).
    const mid: number = 60;
    const rawMidY: number =
      (1 - HUMAN_LIP_CLOSURE.upper) * adult.positions[3 * adult.at(1, 0, mid) + 1]! +
      HUMAN_LIP_CLOSURE.upper * adult.positions[3 * adult.at(-1, 0, mid) + 1]!;
    const smoothMidY: number = adultClosed[3 * adult.at(1, 0, mid) + 1]!;
    const baselineY: number =
      (1 - HUMAN_LIP_CLOSURE.upper) * 0.001 + HUMAN_LIP_CLOSURE.upper * -0.001;
    assert.ok(
      Math.abs(smoothMidY - baselineY) < 0.5 * Math.abs(rawMidY - baselineY),
      `expected sawtooth smoothing: smooth=${smoothMidY}, raw=${rawMidY}, base=${baselineY}`,
    );
    // Coarse sheet (21 columns) at child scale stays exact (LOESS skipped).
    const coarseChild = denseSheets(21, scale);
    const coarseSeal: IHumanLipSeal | null = prepareHumanLipSeal({
      ...coarseChild,
      upper: { red: LIP.red * scale, reach: LIP.reach * scale },
      lower: { red: LIP.red * scale, reach: LIP.reach * scale },
    });
    assert.ok(coarseSeal);
    const coarseClosed = moved(coarseSeal, coarseChild.positions, "close").skin;
    const coarseMid: number = 10;
    const expectedCoarseY: number =
      (1 - HUMAN_LIP_CLOSURE.upper) * coarseChild.positions[3 * coarseChild.at(1, 0, coarseMid) + 1]! +
      HUMAN_LIP_CLOSURE.upper * coarseChild.positions[3 * coarseChild.at(-1, 0, coarseMid) + 1]!;
    assert.ok(
      Math.abs(coarseClosed[3 * coarseChild.at(1, 0, coarseMid) + 1]! - expectedCoarseY) < 1e-12,
    );
  });

  test.each([1, -1] as const)("every folded rim vertex on side %i reaches its opposite lip in three dimensions", (side) => {
    const sheets = createHumanLipSheets(() => 0);
    const seal = sealOf(sheets);
    // Posing a rim can turn one short edge back over the previous
    // segment. In a vertical section the first hit already touches
    // the other lip, but this vertex still stands 0.21 mm forward.
    const posed = sheets.positions.slice();
    const v = sheets.at(side, 0, 11);
    posed[3 * v + 2] = -0.00125;
    posed[3 * v] = 0.00021;
    const gap = seal.separation(posed);
    const { skin } = moved(seal, posed, "close");
    const after = seal.separation(skin);
    // Both lips can move sideways. Compare the full three-dimensional
    // distance to the opposite material point, even if the pose has
    // carried the original station past its neighbour.
    const opposite = sheets.at(side === 1 ? -1 : 1, 0, 11);
    const miss = AutoMovieGeometryMath.hypot(
      skin[3 * v]! - skin[3 * opposite]!,
      skin[3 * v + 1]! - skin[3 * opposite + 1]!,
      skin[3 * v + 2]! - skin[3 * opposite + 2]!,
    );
    assert.ok(skin[3 * v + 2]! > skin[3 * sheets.at(side, 0, 10) + 2]!);
    assert.ok(gap >= 0.00021 && after <= 0.00004 && miss <= 0.00004, JSON.stringify({ gap, after, miss }));
  });

  test.each([8, 16])("matches the same material through a turn of %i intervals, reading each coordinate at most once per seal", (n) => {
    const positions: number[] = [];
    const indices: number[] = [];
    const count = n + 1;
    for (const side of [1, -1]) {
      for (let row = 0; row < 2; ++row)
        for (let i = 0; i <= n; ++i) {
          const v = positions.length / 3;
          positions.push(0, side * (row + 1) * 0.001, 0.002 * (i - n / 2));
          if (row && i) indices.push(v - count - 1, v - count, v, v - count - 1, v, v - 1);
        }
    }
    const seal = prepareHumanLipSeal({
      positions, indices, upper: LIP, lower: LIP,
      rimSides: new Int8Array(4 * count).fill(1, 0, count).fill(-1, 2 * count, 3 * count),
      lining: new Uint8Array(4 * count),
    });
    assert.ok(seal);
    const reads = new Uint32Array(positions.length);
    const poses = [0, 0.13, 0.5, 1].map((drive) => {
      const posed = positions.slice();
      for (let i = 0; i <= n; ++i) {
        const u = 2 * i / n - 1;
        const v = 3 * (2 * count + i);
        posed[v] = -0.003 * (1 - u * u) * drive;
        posed[v + 1]! -= 0.008 * (1 - u * u) * drive;
        posed[v + 2]! += 0.001 * (1 - u * u) * drive;
      }
      const shift = new Float64Array(3 * seal.vertices.length);
      seal.close(new Proxy(posed, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads[Number(key)]!;
          return Reflect.get(target, key);
        },
      }), shift);
      seal.vertices.forEach((v, j) => {
        for (let axis = 0; axis < 3; ++axis) posed[3 * v + axis]! += shift[3 * j + axis]!;
      });
      return posed;
    });
    // The two rows behind the rims move with the skin,
    // but none of their posed positions decides the seam.
    const total = reads.reduce((sum, r) => sum + r, 0);
    const gaps = poses.map((pose) => seal.separation(pose));
    assert.ok(total <= 3 * poses.length * seal.edges.length && gaps.every((gap) => gap < 1e-12),
      JSON.stringify({ total, edges: seal.edges.length, gaps }));
    for (let i = 0; i < reads.length; ++i)
      assert.ok(reads[i]! <= (Math.floor(i / (3 * count)) % 2 === 0 ? poses.length : 0));
    // Check the driven seam itself against the stated motion. Copying
    // a stationary sealed pose would also leave no gap.
    const share = HUMAN_LIP_CLOSURE.upper;
    for (let i = 0; i <= n; ++i) {
      const u = 2 * i / n - 1;
      const w = 1 - u * u;
      const seam = [
        -0.003 * share * w,
        0.001 - share * (0.002 + 0.008 * w),
        positions[3 * i + 2]! + 0.0005 * w,
      ];
      for (const v of [i, 2 * count + i])
        for (let axis = 0; axis < 3; ++axis)
          assert.ok(Math.abs(poses[3]![3 * v + axis]! - seam[axis]!) < 1e-12);
    }
    for (const [j, w] of [0.13, 0.5].entries())
      for (let i = 0; i < positions.length; ++i)
        assert.ok(Math.abs(poses[j + 1]![i]! - ((1 - w) * poses[0]![i]! + w * poses[3]![i]!)) < 1e-12);
  });

  test("is absent from a skin without two edges", (): void => {
    const sheets: Sheets = createHumanLipSheets();
    assert.equal(
      prepareHumanLipSeal({
        ...sheets,
        rimSides: sheets.rimSides.map((side: number): number => Math.max(0, side)),
        lining: new Uint8Array(sheets.count),
        upper: LIP,
        lower: LIP,
      }),
      null,
    );
  });
});
