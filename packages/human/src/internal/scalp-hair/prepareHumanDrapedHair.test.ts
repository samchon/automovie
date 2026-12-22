import { nclose } from "@automovie/config";
import type {
  AutoMovieHumanHairCurl,
  AutoMovieVector3Tuple,
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_HAIR_CARD } from "../hair-material/HUMAN_HAIR_CARD";
import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanScalpSample } from "../hair-surface/IHumanScalpSample";
import type { IHumanScalpSurface } from "../hair-surface/IHumanScalpSurface";
import { HUMAN_HAIR_HELICES } from "./HUMAN_HAIR_HELICES";
import type { IHumanHairHelix } from "./IHumanHairHelix";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import { curlHumanHair } from "./curlHumanHair";
import { emitHumanHairCards } from "./emitHumanHairCards";
import { prepareHumanDrapedHair } from "./prepareHumanDrapedHair";
import { prepareHumanHeadHair } from "./prepareHumanHeadHair";
import { roundHumanHairTurns } from "./roundHumanHairTurns";

/** Curve diameters that define the classes, centimetres: Richena et al. 2025, figure S2. */
const LIMITS: readonly (readonly [AutoMovieHumanHairCurl, number, number])[] = [
  ["II", 5.7, 10.8], ["III", 3.1, 5.7], ["IV", 1.2, 3.1],
];

/** A spherical head about the origin, whose ray contacts have closed forms. */
function sphere(radius: number): { readonly cranium: IHumanHairCranium; readonly surface: IHumanScalpSurface } {
  return {
    surface: {
      generation: {},
      sample(azimuth: number, fraction: number): IHumanScalpSample {
        const elevation: number = fraction * Math.PI / 2;
        const [c, s]: [number, number] = [Math.cos(elevation), Math.sin(elevation)];
        const normal: AutoMovieVector3Tuple = [c * Math.cos(azimuth), s, c * Math.sin(azimuth)];
        return {
          position: [radius * normal[0], radius * normal[1], radius * normal[2]], normal,
          tangent: [-s * Math.cos(azimuth), c, -s * Math.sin(azimuth)],
        };
      },
    },
    cranium: {
      centre: [0, 0, 0], breadth: radius, depth: radius, height: radius, neck: -0.3,
      radius: (): number => radius,
      obstruct(from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple): AutoMovieVector3Tuple | null {
        const step: AutoMovieVector3Tuple = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
        const a: number = dot(step, step);
        const b: number = dot(from, step);
        const root: number = b * b - a * (dot(from, from) - radius * radius);
        if (b >= 0 || root <= 0) return null;
        const t: number = (-b - Math.sqrt(root)) / a;
        // A start on the sphere is its own skin, not an entry.
        return t > 1e-9 && t < 1 ? [from[0] + t * step[0], from[1] + t * step[1], from[2] + t * step[2]] : null;
      },
    },
  };
}

function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function drape(hair: Partial<IAutoMovieHumanScalpHair>, radius: number = 0.1): IHumanScalpHair {
  const { cranium, surface }: ReturnType<typeof sphere> = sphere(radius);
  return prepareHumanDrapedHair(
    surface, cranium, { style: "crop", length: 60, curl: "I", ...hair },
    { count: 200, sectors: 32, width: 0.018, boundary: (): number => Math.PI / 2 },
  );
}

/** Guides as arrays of points. */
function guides(hair: IHumanScalpHair): AutoMovieVector3Tuple[][] {
  const { points, starts }: IHumanHairStrands = hair.strands;
  return Array.from({ length: hair.guides }, (_: unknown, i: number): AutoMovieVector3Tuple[] =>
    Array.from({ length: starts[i + 1]! - starts[i]! }, (__: unknown, k: number): AutoMovieVector3Tuple => {
      const at: number = 3 * (starts[i]! + k);
      return [points[at]!, points[at + 1]!, points[at + 2]!];
    }));
}

function extent(guide: readonly AutoMovieVector3Tuple[]): number {
  let sum: number = 0;
  for (let k: number = 1; k < guide.length; ++k)
    sum += Math.hypot(...guide[k]!.map((value: number, axis: number): number => value - guide[k - 1]![axis]!));
  return sum;
}

/** Guide points where the hair turns back on itself, which any-hair cuts no card through. */
function folds(hair: IHumanScalpHair): number {
  let count: number = 0;
  for (const guide of guides(hair))
    for (let k: number = 1; k + 1 < guide.length; ++k) {
      const [last, next]: AutoMovieVector3Tuple[] = [k - 1, k].map((i: number): AutoMovieVector3Tuple =>
        guide[i]!.map((value: number, axis: number): number => guide[i + 1]![axis]! - value) as AutoMovieVector3Tuple);
      if (dot(last!, next!) <= 0.02 * Math.hypot(...last!) * Math.hypot(...next!)) ++count;
    }
  return count;
}

test("each sourced helix matches a circle inside its own class's measured limits", (): void => {
  const free: IHumanHairCranium = {
    ...sphere(0.1).cranium, radius: (): null => null, obstruct: (): null => null,
  };
  assert.equal(HUMAN_HAIR_HELICES.I, null);
  for (const [curl, low, high] of LIMITS) {
    const helix: IHumanHairHelix = HUMAN_HAIR_HELICES[curl]!;
    const axis: number[] = [];
    for (let k: number = 0; k <= 48; ++k) axis.push(0, -helix.pitch * k / 8, 0);
    const wound: number[] = curlHumanHair(free, axis, helix, 0.7, 6 * helix.pitch);
    // The curl reaches full amplitude after the first quarter.
    for (let k: number = 16; k + 2 <= 48; ++k) {
      const [a, b, c]: AutoMovieVector3Tuple[] = [k, k + 1, k + 2].map(
        (i: number): AutoMovieVector3Tuple => [wound[3 * i]!, wound[3 * i + 1]!, wound[3 * i + 2]!],
      );
      const ab: number = extent([a!, b!]);
      const bc: number = extent([b!, c!]);
      const ca: number = extent([c!, a!]);
      const half: number = (ab + bc + ca) / 2;
      const area: number = Math.sqrt(half * (half - ab) * (half - bc) * (half - ca));
      const diameter: number = 100 * ab * bc * ca / (2 * area);
      assert.ok(diameter > low && diameter < high, `${curl} measures ${diameter} cm.`);
    }
  }
});

test("draped guides keep their roots and straightened length and stay outside two head sizes", (): void => {
  const folded: number[] = [];
  for (const radius of [0.085, 0.1])
    for (const curl of ["I", "II", "III", "IV"] as const) {
      const hair: IHumanScalpHair = drape({ curl, length: 100 }, radius);
      const other: IHumanScalpHair = drape({ curl, length: 60 }, radius);
      assert.equal(hair.guides, 200);
      guides(hair).forEach((guide: AutoMovieVector3Tuple[], i: number): void => {
        // Roots ignore length and curl and lie on the skin.
        assert.deepEqual(guide[0], guides(other)[i]![0]);
        assert.ok(nclose(Math.hypot(...guide[0]!), radius, 1e-12));
        assert.ok(nclose(extent(guide), 0.1, 1e-12));
        for (const point of guide) assert.ok(Math.hypot(...point) >= radius - 1e-9);
      });
      folded.push(folds(hair));
    }
  assert.deepEqual(folded, [0, 0, 0, 0, 0, 0, 0, 0]);
});

test("rounding a right angle preserves both ends and never bridges through skin", (): void => {
  const { cranium }: ReturnType<typeof sphere> = sphere(0.1);
  const guide: number[] = [0, 0.1, 0, 0, 0.11, 0, 0.02, 0.11, 0];
  const rounded: number[] = [...guide];
  assert.ok(roundHumanHairTurns(cranium, rounded));
  assert.equal(rounded.length, 12);
  assert.deepEqual(rounded.slice(0, 3), guide.slice(0, 3));
  assert.deepEqual(rounded.slice(-3), guide.slice(-3));
  assert.ok(nclose(rounded[4]!, 0.105, 1e-12));
  assert.ok(nclose(rounded[6]!, 0.005, 1e-12));
  const contact: AutoMovieVector3Tuple = [0.0025, 0.1075, 0];
  const blocked: number[] = [...guide];
  assert.equal(roundHumanHairTurns({ ...cranium, obstruct: () => contact }, blocked), false);
  assert.deepEqual(blocked, guide);
  const reversed: number[] = [0, 0.1, 0, 0, 0.11, 0, 0, 0.105, 0];
  assert.ok(roundHumanHairTurns(cranium, reversed));
  assert.deepEqual(reversed, [0, 0.1, 0, 0, 0.105, 0]);
});

test("a short cut is longest at the crown, shorter at the sides and shortest at the back", (): void => {
  for (const length of [18, 60]) {
    const cut: AutoMovieVector3Tuple[][] = guides(drape({ style: "short", length }));
    /** Lengths of the hair whose root passes, as shares of the authored one. */
    function shares(inside: (root: AutoMovieVector3Tuple) => boolean): number[] {
      return cut.filter(([root]: AutoMovieVector3Tuple[]): boolean => inside(root!))
        .map((guide: AutoMovieVector3Tuple[]): number => 1000 * extent(guide) / length);
    }
    const crown: number[] = shares((root: AutoMovieVector3Tuple): boolean => root[1] >= 0.095);
    const sides: number[] = shares(
      (root: AutoMovieVector3Tuple): boolean => root[1] <= 0.035 && root[0] >= -0.015);
    const back: number[] = shares(
      (root: AutoMovieVector3Tuple): boolean => root[1] <= 0.035 && root[0] <= -0.085);
    assert.ok(crown.length > 0 && sides.length > 0 && back.length > 0);
    assert.ok(nclose(Math.max(...crown), 1, 1e-9));
    // Each region is uniform where its weight has run out.
    for (const region of [sides, back])
      assert.ok(nclose(Math.max(...region), Math.min(...region), 1e-9));
    assert.ok(back[0]! < sides[0]! && sides[0]! < 1);
    // Every other root lies between the two ends.
    const all: number[] = shares((): boolean => true);
    assert.ok(Math.min(...all) >= back[0]! - 1e-9 && Math.max(...all) <= 1 + 1e-9);
  }
});

test("a buzzed crop stands on the scalp and a longer or short swept cut falls", (): void => {
  /** Mean rise of the tips over the skin as a share of the hair's length. */
  function stand(hair: Partial<IAutoMovieHumanScalpHair>): number {
    const cut: AutoMovieVector3Tuple[][] = guides(drape(hair));
    return cut.reduce((sum: number, guide: AutoMovieVector3Tuple[]): number =>
      sum + Math.hypot(...guide.at(-1)!) - 0.1, 0) / cut.length / ((hair.length ?? 60) / 1000);
  }
  assert.ok(stand({ length: 18 }) > 0.5);
  assert.ok(stand({ length: 60 }) < 0.5);
  assert.ok(stand({ style: "short", length: 18 }) < 0.5);
});

test("a standing crop overlaps adjacent roots when seen normal to the scalp", (): void => {
  // The nominal allocation covers a hemisphere in cells of this mean area.
  // Even after foreshortening, a lock should span a neighbouring cell.
  const pitch: number = Math.sqrt(2 * Math.PI * 0.1 * 0.1 / 1601);
  for (const guide of guides(drape({ length: 18 }))) {
    const root: AutoMovieVector3Tuple = guide[0]!;
    const tip: AutoMovieVector3Tuple = guide.at(-1)!;
    const radial: number = dot(root, tip) / dot(root, root);
    const span: number = Math.hypot(...tip.map((x: number, i: number): number => x - radial * root[i]!));
    assert.ok(span >= pitch, `Projected reach ${span} falls short of ${pitch}.`);
  }
});

test("a bob hangs every guide to one level below the vertex", (): void => {
  for (const radius of [0.085, 0.1]) {
    const hair: IHumanScalpHair = drape({ style: "bob", length: 160 }, radius);
    const strands: AutoMovieVector3Tuple[][] = guides(hair);
    const { positions }: IAutoMovieMesh = hair.create();
    for (const end of hair.strands.starts.slice(1)) {
      assert.ok(nclose(positions[6 * end - 5]!, radius - 0.16, 1e-12));
      assert.ok(nclose(positions[6 * end - 2]!, radius - 0.16, 1e-12));
    }
    for (const guide of strands) {
      assert.ok(nclose(guide.at(-1)![1], radius - 0.16, 1e-12));
      assert.ok(guide.slice(0, -1).every((point: AutoMovieVector3Tuple): boolean => point[1] > radius - 0.16));
    }
    // Hair that rounds the head is longer than the straight drop.
    assert.ok(Math.max(...strands.map(extent)) > 0.16);
    // The parting sends each side of the crown to its own side.
    for (const guide of strands)
      if (Math.abs(guide[0]![2]) > 0.3 * radius) assert.ok(guide.at(-1)![2] * guide[0]![2] > 0);
    // Nothing hangs over the face: within 45 degrees of the front no hair sinks
    // more than its first step below the hairline, which lies on the equator.
    for (const guide of strands) {
      const step: number = extent(guide.slice(0, 2));
      for (const [x, y, z] of guide)
        if (x > Math.abs(z)) assert.ok(y > -step);
    }
  }
});

test("a curled bob walks the comb of the straight one and pays only for its own turns", (): void => {
  /** Skin tests of one bob, and its points. */
  function count(curl: AutoMovieHumanHairCurl): { readonly tests: number; readonly points: number } {
    const { cranium, surface }: ReturnType<typeof sphere> = sphere(0.1);
    let tests: number = 0;
    const hair: IHumanScalpHair = prepareHumanDrapedHair(surface, {
      ...cranium,
      // Without skin the outline of the roots alone holds the hair out.
      radius: (): null => null,
      obstruct(): null {
        ++tests;
        return null;
      },
    }, { style: "bob", length: 160, curl }, {
      count: 60, sectors: 32, width: 0.018, boundary: (): number => Math.PI / 2,
    });
    return { tests, points: hair.strands.points.length / 3 };
  }
  const straight: ReturnType<typeof count> = count("I");
  const coiled: ReturnType<typeof count> = count("IV");
  // Eight chords to each 14 mm of drop give a coil many more points.
  assert.ok(coiled.points > 3 * straight.points);
  // Winding tests a free point once. A comb at those chords would test it once
  // when it walks there and once in each of its four fairing passes.
  assert.ok(coiled.tests - straight.tests < 2 * coiled.points);
});

test("cuts that reach the shoulders or miss their hairline are refused", (): void => {
  assert.throws((): IHumanScalpHair => drape({ style: "bob", length: 401 }), /401 mm reaches the shoulders/u);
  assert.throws((): IHumanScalpHair => drape({ length: 900 }), /900 mm reaches the shoulders/u);
  assert.throws((): IHumanScalpHair => drape({ style: "bob", length: 60 }), /above part of its hairline/u);
  assert.throws((): IHumanScalpHair => drape({ curl: "VI" }), /no helix/u);
});

test("a cut replays exactly and its cards run along its guides inside their image", (): void => {
  const hair: IHumanScalpHair = drape({ curl: "III", length: 80 });
  assert.deepEqual(hair.strands, drape({ curl: "III", length: 80 }).strands);
  const card: IAutoMovieMesh = hair.create();
  const uvs: number[] = card.uvs!;
  const { points, starts }: IHumanHairStrands = hair.strands;
  assert.equal(card.positions.length, 2 * points.length);
  for (let guide: number = 0; guide < hair.guides; ++guide) {
    const widths: number[] = [];
    for (let i: number = starts[guide]!; i < starts[guide + 1]!; ++i) {
      let width: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        const left: number = card.positions[6 * i + k]!;
        const right: number = card.positions[6 * i + 3 + k]!;
        assert.ok(nclose((left + right) / 2, points[3 * i + k]!, 1e-12));
        width += (right - left) * (right - left);
      }
      widths.push(Math.sqrt(width));
      // Both corners share a row, rows run from root to tip, and no sample
      // leaves the painted tile for its transparent border.
      assert.equal(uvs[4 * i + 1], uvs[4 * i + 3]);
      if (i > starts[guide]!) assert.ok(uvs[4 * i + 1]! > uvs[4 * i - 3]!);
      for (const corner of [0, 2]) {
        const u: number = uvs[4 * i + corner]! * HUMAN_HAIR_CARD.width;
        const v: number = uvs[4 * i + 1]! * HUMAN_HAIR_CARD.height;
        assert.ok(u > HUMAN_HAIR_CARD.gutter && u < HUMAN_HAIR_CARD.width - HUMAN_HAIR_CARD.gutter);
        assert.ok(v > HUMAN_HAIR_CARD.gutter && v < HUMAN_HAIR_CARD.height - HUMAN_HAIR_CARD.gutter);
      }
    }
    // A card opens from its root to its full width and closes toward its tip.
    const widest: number = Math.max(...widths);
    assert.ok(nclose(widest, 0.018, 1e-12));
    assert.ok(widths[0]! < widest && widths.at(-1)! < widths[0]!);
  }
  for (let i: number = 0; i < card.normals!.length; i += 3)
    assert.ok(nclose(Math.hypot(...card.normals!.slice(i, i + 3)), 1, 1e-12));
});

test("a card keeps the outer side of its root along the hair without twisting", (): void => {
  const turns: number = 64;
  /** A quarter circle about the origin in the plane of two unit axes. */
  function arc(from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple): number[] {
    return Array.from({ length: turns + 1 }, (_: unknown, k: number): number[] => {
      const angle: number = Math.PI / 2 * k / turns;
      return from.map((value: number, axis: number): number =>
        0.1 * (Math.cos(angle) * value + Math.sin(angle) * to[axis]!));
    }).flat();
  }
  const mesh: IAutoMovieMesh = emitHumanHairCards({
    points: Float64Array.from([...arc([0, 1, 0], [1, 0, 0]), ...arc([0, 1, 0], [0, 0, 1])]),
    starts: Uint32Array.of(0, turns + 1, 2 * (turns + 1)),
    normals: Float64Array.of(0, 1, 0, 0, 1, 0),
  }, 0.018);
  // A great circle carries its normal without a turn about itself, so the card
  // faces straight out at every point and shows its front on the outside.
  for (let i: number = 0; i < mesh.positions.length; i += 6) {
    const middle: AutoMovieVector3Tuple = [0, 1, 2].map((k: number): number =>
      (mesh.positions[i + k]! + mesh.positions[i + 3 + k]!) / 0.2) as AutoMovieVector3Tuple;
    const normal: AutoMovieVector3Tuple = [mesh.normals![i]!, mesh.normals![i + 1]!, mesh.normals![i + 2]!];
    // The first and last chords stand half a step off the circle's tangent.
    assert.ok(dot(normal, middle) >= Math.cos(Math.PI / 4 / turns) - 1e-12);
  }
  const { positions, indices }: IAutoMovieMesh = mesh;
  for (let i: number = 0; i < indices!.length; i += 3) {
    const [a, b, c]: AutoMovieVector3Tuple[] = [0, 1, 2].map((k: number): AutoMovieVector3Tuple =>
      positions.slice(3 * indices![i + k]!, 3 * indices![i + k]! + 3) as AutoMovieVector3Tuple);
    const ab: AutoMovieVector3Tuple = [b![0] - a![0], b![1] - a![1], b![2] - a![2]];
    const ac: AutoMovieVector3Tuple = [c![0] - a![0], c![1] - a![1], c![2] - a![2]];
    const face: AutoMovieVector3Tuple = [
      ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0],
    ];
    assert.ok(dot(face, a!) > 0);
  }
  // A guide that leaves along its own normal picks an orthogonal side axis
  // instead of failing, while a zero-length step is still refused.
  const upright: IAutoMovieMesh = emitHumanHairCards({
    points: Float64Array.of(0, 0.1, 0, 0, 0.11, 0), starts: Uint32Array.of(0, 2), normals: Float64Array.of(0, 1, 0),
  }, 0.018);
  assert.equal(upright.positions.length, 12);
  assert.ok(nclose(
    Math.hypot(
      upright.positions[3]! - upright.positions[0]!,
      upright.positions[4]! - upright.positions[1]!,
      upright.positions[5]! - upright.positions[2]!,
    ),
    0.018 * 0.8,
    1e-12,
  ));
  assert.throws((): IAutoMovieMesh => emitHumanHairCards({
    points: Float64Array.of(0, 0.1, 0, 0, 0.1, 0), starts: Uint32Array.of(0, 2), normals: Float64Array.of(0, 1, 0),
  }, 0.018), /no direction or side/u);
});

test("a guide that doubles back carries no card and leaves its neighbours' cards whole", (): void => {
  // The last turn has a cosine of 0.04, just wider than a fold.
  const bent: number[] = [0, 0.1, 0, 0.01, 0.1, 0, 0.02, 0.1, 0, 0.0204, 0.11, 0];
  // The last step of this one runs back along the one before it.
  const folded: number[] = [0, 0.1, 0, 0.01, 0.1, 0, 0.02, 0.1, 0, 0.011, 0.104, 0];
  function emit(...guides: number[][]): IAutoMovieMesh {
    return emitHumanHairCards({
      points: Float64Array.from(guides.flat()),
      starts: Uint32Array.from(guides.reduce((sum: number[], guide: number[]): number[] =>
        [...sum, sum.at(-1)! + guide.length / 3], [0])),
      normals: Float64Array.from(guides.flatMap((): number[] => [0, 1, 0])),
    }, 0.018);
  }
  assert.deepEqual(emit(bent, folded, bent), emit(bent, bent));
  assert.equal(emit(folded).positions.length, 0);
});

test("a cut samples each root once and refuses a replaced head", (): void => {
  const { cranium, surface }: ReturnType<typeof sphere> = sphere(0.1);
  let reads: number = 0;
  let generation: object = {};
  const live: IHumanScalpSurface = {
    get generation(): object { return generation; },
    sample(azimuth: number, fraction: number): IHumanScalpSample | null {
      ++reads;
      return surface.sample(azimuth, fraction);
    },
  };
  function cut(): IHumanScalpHair {
    return prepareHumanDrapedHair(live, cranium, { style: "crop", length: 18, curl: "I" }, {
      count: 200, sectors: 32, width: 0.018, boundary: (): number => Math.PI / 2,
    });
  }
  const hair: IHumanScalpHair = cut();
  const first: IAutoMovieMesh = hair.create();
  first.positions.fill(NaN);
  assert.ok(hair.create().positions.every(Number.isFinite));
  assert.equal(reads, 200);
  generation = {};
  assert.throws((): IAutoMovieMesh => hair.create(), /Stale/u);
  const { sample }: IHumanScalpSurface = live;
  Object.assign(live, { sample(azimuth: number, fraction: number): IHumanScalpSample | null {
    generation = {};
    return sample(azimuth, fraction);
  } });
  assert.throws(cut, /Stale/u);
});

test("no guide grows under an ear, and the others keep their roots", (): void => {
  const { cranium, surface }: ReturnType<typeof sphere> = sphere(0.1);
  function cut(sample: IHumanScalpSurface["sample"]): AutoMovieVector3Tuple[] {
    return guides(prepareHumanDrapedHair(
      { generation: surface.generation, sample }, cranium, { style: "crop", length: 18, curl: "I" },
      { count: 200, sectors: 32, width: 0.018, boundary: (): number => Math.PI / 2 },
    )).map((guide: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple => guide[0]!);
  }
  const all: AutoMovieVector3Tuple[] = cut(surface.sample);
  const eared: AutoMovieVector3Tuple[] = cut((azimuth: number, fraction: number): IHumanScalpSample | null =>
    azimuth > 1.4 && azimuth < 1.8 ? null : surface.sample(azimuth, fraction));
  assert.ok(eared.length > 0 && eared.length < all.length);
  assert.deepEqual(eared, all.filter(([x, , z]: AutoMovieVector3Tuple): boolean => {
    const azimuth: number = Math.atan2(z, x);
    return !(azimuth > 1.4 && azimuth < 1.8);
  }));
});

test("shaving and refused fields never read the head", (): void => {
  const skin: Parameters<typeof prepareHumanHeadHair>[0] = new Proxy({} as Parameters<typeof prepareHumanHeadHair>[0], {
    get(): never { throw new Error("The head was read."); },
  });
  const crop: IAutoMovieHumanScalpHair = {
    style: "crop", length: 18, curl: "I", hairline: "round", color: "brown",
  };
  assert.equal(prepareHumanHeadHair(skin, { ...crop, length: 0, style: "bob" }), null);
  for (const edit of [
    { length: -1 }, { length: NaN }, { length: 1500.5 }, { curl: "V" }, { curl: "VIII" },
    { hairline: "rectangular" }, { hairline: "triangular" },
  ] satisfies Partial<IAutoMovieHumanScalpHair>[])
    assert.throws((): unknown => prepareHumanHeadHair(skin, { ...crop, ...edit }), RangeError);
  assert.throws((): unknown => prepareHumanHeadHair(skin, crop), /The head was read/u);
});
