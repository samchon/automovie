import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftWindingEvidence } from "./ILoftWindingEvidence";
import { blendLoftReadings } from "./blendLoftReadings";
import { cutLoftReading } from "./cutLoftReading";
import { findActiveBlendDetail } from "./findActiveBlendDetail";
import { measureLoftGap } from "./measureLoftGap";
import { measureLoftRoom } from "./measureLoftRoom";
import { prepareLoftGapSkin } from "./prepareLoftGapSkin";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { readLoftComposition } from "./readLoftComposition";
import { resolveLoftBlendDetail } from "./resolveLoftBlendDetail";

/** Radius of every ball. */
const ROUND: number = 10;

/** A ball around a place on the plane x = 0. */
function ball(name: string, [, y, z]: AutoMovieVector3Tuple): ILoftComposition.IPart {
  const at = (up: number, wide: number, turn: number): AutoMovieVector3Tuple =>
    [wide * cosBinary64(turn), y + up, z + wide * sinBinary64(turn)];
  return {
    type: "part", name, frame: null, root: 0,
    solid: prepareLoftSolid({
      detail: 1.5, start: at(-ROUND, 0, 0), end: at(ROUND, 0, 0),
      rows: [1, 2, 3, 4, 5, 6, 7].map((i) => Array.from({ length: 16 }, (_, j) =>
        at(-ROUND * cosBinary64((Math.PI * i) / 8), ROUND * sinBinary64((Math.PI * i) / 8), (Math.PI * j) / 8))),
    }),
  };
}

/**
 * A ball with a hollow in its top, and a lid that is joined to its rim. A join rounds every wall it meets, so the
 * lid is joined before the hollow is cut, and laid over the hollow again without a round.
 */
const [BODY, CUT, LID]: AutoMovieVector3Tuple[] = [[0, 0, 0], [0, 0, 12], [0, 14, 10]] as AutoMovieVector3Tuple[];
const [EDGE, JOIN]: [number, number] = [0.4, 7];
const lid: ILoftComposition.IPart = ball("lid", LID!);
const joined: ILoftComposition = { type: "union", radius: JOIN, children: [ball("body", BODY!), lid] };
const covered: ILoftComposition = { type: "union", radius: 0, children: [
  { type: "difference", radius: EDGE, children: [joined, ball("cut", CUT!)] }, lid,
] };

const read = (tree: ILoftComposition, [x, y, z]: AutoMovieVector3Tuple): number => readLoftComposition(tree, x, y, z)!.distance;
/** Distance to the skin of a ball that is exactly round. */
const round = ([, cy, cz]: AutoMovieVector3Tuple, [, y, z]: AutoMovieVector3Tuple): number => hypotBinary64(y - cy, z - cz) - ROUND;
/** The place on the skin of the lid that lies this way from its middle. */
const onLid = (turn: number): AutoMovieVector3Tuple =>
  [0, LID![1] - ROUND * cosBinary64(turn), LID![2] - ROUND * sinBinary64(turn)];

test("a nested solid getter cannot replace the outer winding evidence", () => {
  const source = ball("body", BODY!);
  const expected = new Map<ILoftComposition.IPart, ILoftWindingEvidence>();
  const nested = new Map<ILoftComposition.IPart, ILoftWindingEvidence>();
  const actual = new Map<ILoftComposition.IPart, ILoftWindingEvidence>();
  const part: ILoftComposition.IPart = {
    ...source,
    get solid(): ILoftComposition.IPart["solid"] {
      readLoftComposition(source, -12, 1, 2, Infinity, nested);
      return source.solid;
    },
  };
  const control = readLoftComposition(source, 7, 1, 2, Infinity, expected);
  const reading = readLoftComposition(part, 7, 1, 2, Infinity, actual);
  assert.ok(control && control.distance < 0);
  assert.equal(reading?.distance, control.distance);
  const inside = expected.get(source);
  const outside = nested.get(source);
  assert.ok(inside && outside);
  assert.notEqual(inside.nearest, outside.nearest);
  assert.deepEqual(actual.get(part), inside);
});

test("a part that is laid over the hollow of a cut without a round stays where it is over the wall", () => {
  // Skin of the lid that hangs in the hollow, as near to its wall as the join is wide.
  for (const turn of [0.35, 0.45, 0.55]) {
    const place: AutoMovieVector3Tuple = onLid(turn);
    const wall: number = -round(CUT!, place);
    assert.ok(wall > 0 && wall < JOIN / 2 && wall - round(BODY!, place) > EDGE, `the wall lies ${wall} away`);
    assert.equal(read(covered, place), read(lid, place));
  }
});

test("the final union comparison retains no gap entry or wrapper", () => {
  const detail = 1.437501879;
  const children = [[0, 11, 0], [0, -11, 0], [0, 100, 0]].map((point, i) => {
    const part = ball(String(i), point as AutoMovieVector3Tuple);
    return { ...part, solid: { ...part.solid, detail } };
  });
  const [a, b] = children.slice(0, 2).map((part) => readLoftComposition(part, 0, 0, 0)!);
  const expected = blendLoftReadings(a!, b!, JOIN);
  assert.ok(expected !== a && expected !== b);
  const push = Array.prototype.push;
  const min = Math.min;
  for (const count of [8, 16]) {
    for (const missing of [false, true]) {
      const nodes = missing ? children : children.slice(0, 2);
      const unions: ILoftComposition[] = Array.from({ length: count }, () =>
        ({ type: "union", radius: JOIN, children: nodes }));
      let appends = 0;
      let cellMinima = 0;
      let readings: (ILoftComposition.IReading | null)[];
      try {
        Array.prototype.push = function (this: unknown[], ...items: unknown[]): number {
          const skin = items[0];
          if (skin && typeof skin === "object" && "cell" in skin &&
              "reading" in skin && "slope" in skin) ++appends;
          return push.apply(this, items);
        };
        Math.min = (...values: number[]): number => {
          if (values.length === 2 && values[0] === detail && values[1] === detail) ++cellMinima;
          return min(...values);
        };
        readings = unions.map((tree) => readLoftComposition(tree, 0, 0, 0));
      } finally {
        Array.prototype.push = push;
        Math.min = min;
      }
      // One cell minimum for the gap and one for the blend. A wrapper takes a third.
      assert.equal(cellMinima, (missing ? 3 : 2) * count);
      assert.equal(appends, missing ? count : 0);
      for (const reading of readings) assert.deepEqual(reading, expected);
    }
  }
});

test("a join of many children looks at each of them once and reads what a join of one after another does", () => {
  const places: AutoMovieVector3Tuple[] = [[0, 11, 0], [0, 0, 11], [0, -11, 0], [0, 0, -11]];
  let details: number = 0;
  const balls = places.map((place, i): ILoftComposition.IPart => {
    const source: ILoftComposition.IPart = ball(`${i}`, place);
    return { ...source, solid: { ...source.solid, get detail() { ++details; return source.solid.detail; } } };
  });
  const tree: ILoftComposition = { type: "union", radius: JOIN, children: balls };
  const held: ILoftComposition = { ...tree, room: measureLoftRoom(tree) };
  for (const [x, y, z] of [[0, 0, 0], [0.3, 0.2, -0.1], [2, 1, 0.5]] as const) {
    details = 0;
    const whole: ILoftComposition.IReading = readLoftComposition(held, x, y, z)!;
    assert.equal(details, balls.length);
    const readings = balls.map((one) => readLoftComposition(one, x, y, z)!);
    details = 0;
    const [first, ...others] = readings;
    const anew = others.reduce((result, other, i) => blendLoftReadings(result, other, JOIN, true, undefined, undefined,
      measureLoftGap(readings.slice(0, i + 1).map(prepareLoftGapSkin), prepareLoftGapSkin(other))), first!);
    // Control: skins that are prepared for each step are looked at again for each.
    assert.ok(details > 2 * balls.length, `${details}`);
    const plain = ({ parts, ...rest }: ILoftComposition.IReading): unknown =>
      ({ ...rest, parts: parts.map(({ part: { name }, weight, reading }) => ({ name, weight, reading })) });
    assert.deepEqual(plain(whole), plain(anew));
  }
});

test("the round of a join stays beside a hollow that is cut from it afterwards", () => {
  // The skins meet at an angle of 110 degrees here, 1 apart, so the join stands out of both by about 0.6.
  const place: AutoMovieVector3Tuple = onLid(1.266);
  assert.ok(round(CUT!, place) > EDGE && Math.abs(round(BODY!, place) - 1) < 0.1);
  assert.ok(read(covered, place) < read(lid, place) - 0.4);
});

test("a distant cut returns the base reading without cloning its parts list", () => {
  const basePart: ILoftComposition.IPart = ball("base", [0, 0, 0]);
  const cutter: ILoftComposition.IPart = ball("cutter", [0, 0, 26]);
  // Point near base surface at (0, 0, 10): base distance ~ 0, cutter distance ~ 6 (> 0.4 and > 2 * LOFT_ROOM * 1.5).
  const direct: ILoftComposition.IReading = readLoftComposition(basePart, 0, 0, 10)!;
  let partMaps: number = 0;
  const origParts = direct.parts;
  const trackedBase: ILoftComposition = {
    ...basePart,
    solid: {
      ...basePart.solid,
      get detail(): number {
        return basePart.solid.detail;
      },
    },
  };
  const cutResult: ILoftComposition.IReading = readLoftComposition(
    { type: "difference", radius: 0.4, children: [trackedBase, cutter] },
    0,
    0,
    10,
  )!;
  assert.equal(cutResult.distance, direct.distance);
  assert.equal(cutResult.hold, direct.hold);
  assert.equal(cutResult.fold, direct.fold);
  assert.equal(cutResult.parts.length, origParts.length);
  assert.equal(cutResult.parts[0]!.weight, 1);
  // Positive check directly on cutLoftReading: when cut is strictly out of blend and gap range,
  // reading is returned unchanged by reference (zero part cloning).
  const farCut: ILoftComposition.IReading = {
    distance: 6,
    hold: 1,
    fold: 0,
    parts: [{ part: cutter, weight: 1, reading: direct.parts[0]!.reading }],
  };
  const guardedBase: ILoftComposition.IReading = {
    ...direct,
    parts: new Proxy(direct.parts, {
      get(target, key, receiver): unknown {
        if (key === "map") ++partMaps;
        return Reflect.get(target, key, receiver);
      },
    }),
  };
  const out: ILoftComposition.IReading = cutLoftReading(guardedBase, farCut, 0.4);
  assert.equal(out, guardedBase);
  assert.equal(partMaps, 0);
});

test("blend detail locally scales cut gap fill without retessellating coarse solids and rejects non-positive detail (#9083)", () => {
  // Two parallel planes facing across a 0.9 mm thin wall: base detail 0.8 mm, cutter detail 1.9 mm.
  // Without local blend detail, 2 * LOFT_ROOM * 0.8 = 1.386 mm erodes the 0.9 mm wall.
  // With local blend detail = 0.4 mm, 2 * LOFT_ROOM * 0.4 = 0.693 mm preserves the wall identically to a 0.4 mm solid.
  const makeShell = (name: string, detail: number): ILoftComposition.IPart => {
    const ring = (y: number): AutoMovieVector3Tuple[] =>
      [[3, y, 0], [0, y, 3], [-3, y, 0], [0, y, -3]];
    return {
      type: "part",
      name,
      frame: null,
      root: 0,
      solid: prepareLoftSolid({
        detail,
        rows: [ring(0), ring(3), ring(6)],
        start: [0, -1, 0],
        end: [0, 7, 0],
      }),
    };
  };
  const coarseBase: ILoftComposition.IPart = makeShell("coarseBase", 0.8);
  const fineBase: ILoftComposition.IPart = makeShell("fineBase", 0.4);
  const cutter: ILoftComposition.IPart = makeShell("cutter", 1.9);
  const makeReading = (
    part: ILoftComposition.IPart,
    distance: number,
    normal: AutoMovieVector3Tuple,
  ): ILoftComposition.IReading => ({
    distance,
    hold: 1,
    fold: 0,
    parts: [{ part, weight: 1, reading: { distance, normal, vertices: [0, 1, 2], shares: [1, 0, 0] } }],
  });

  // Inside base (-0.45 mm from outer wall) and outside cutter (+0.45 mm from cutter wall),
  // parallel outward normals [1, 0, 0] => wall thickness = 0.90 mm.
  const coarseWall: ILoftComposition.IReading = makeReading(coarseBase, -0.45, [1, 0, 0]);
  const fineWall: ILoftComposition.IReading = makeReading(fineBase, -0.45, [1, 0, 0]);
  const cutWall: ILoftComposition.IReading = makeReading(cutter, 0.45, [1, 0, 0]);

  const unrefined = cutLoftReading(coarseWall, cutWall, 0.4);
  const localRefined = cutLoftReading(coarseWall, cutWall, 0.4, 0.4);
  const globalRefined = cutLoftReading(fineWall, cutWall, 0.4);

  // Without local detail, LOFT_ROOM * 0.8 widens the cut past the midpoint (positive / outside!).
  assert.ok(unrefined.distance > 0, `expected coarse gap fill to erode 0.9 mm wall, got ${unrefined.distance}`);
  // With local detail = 0.4, the 0.9 mm wall stays intact (-0.45 mm) and matches global 0.4 mm retessellation exactly!
  assert.equal(localRefined.distance, globalRefined.distance);
  assert.equal(localRefined.distance, -0.45);

  // Fast-path zero-clone check: at negDist = 0.20, cut = 0.70 (apart = 0.50 >= radius 0.40,
  // sum = 0.90 >= 2 * LOFT_ROOM * 0.4 = 0.693 < 2 * LOFT_ROOM * 0.8 = 1.386), local detail = 0.4
  // returns the base reading unchanged by reference without cloning parts.
  const fastBase: ILoftComposition.IReading = makeReading(coarseBase, -0.2, [1, 0, 0]);
  const fastCut: ILoftComposition.IReading = makeReading(cutter, 0.7, [1, 0, 0]);
  assert.ok(cutLoftReading(fastBase, fastCut, 0.4).distance > -0.2);
  assert.ok(cutLoftReading(fastBase, fastCut, 0.4, 0.4) === fastBase);

  // Conservative 2-octave clamp: tiny detail clamps at 0.25 * cell (0.20 mm for 0.8 mm solid).
  assert.equal(resolveLoftBlendDetail(1e-4, 0.8), 0.2);
  assert.equal(resolveLoftBlendDetail(0.4, 0.8), 0.4);
  assert.equal(resolveLoftBlendDetail(1.2, 0.8), 0.8);
  assert.equal(resolveLoftBlendDetail(undefined, 0.8), 0.8);

  // Domain refusals for invalid blend detail values.
  for (const bad of [0, -0.4, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(
      () =>
        readLoftComposition(
          { type: "difference", radius: 0.4, detail: bad, children: [coarseBase, cutter] },
          0,
          0,
          0,
        ),
      RangeError,
    );
  }
});

test("findActiveBlendDetail evaluates base explicitly under measureLoftGap opposing walls and deduplicates repeated solids", () => {
  // Reproduces the exact opposing-wall gap-fill counterexample:
  // r = cell = 0.4, base = 0, cutter = 0.3, facing after negation = -0.99.
  // `cutLoftReading` lifts `centre` to ~0.33954 (`centre + cutter > 1.5 * 0.4 = 0.6`),
  // so reusing `centre` as `base` would falsely miss active refinement when `side = 0.42`.
  const makeShell = (name: string, detail: number): ILoftComposition.IPart => {
    const ring = (y: number): AutoMovieVector3Tuple[] =>
      [[3, y, 0], [0, y, 3], [-3, y, 0], [0, y, -3]];
    return {
      type: "part",
      name,
      frame: null,
      root: 0,
      solid: prepareLoftSolid({
        detail,
        rows: [ring(0), ring(3), ring(6)],
        start: [0, -1, 0],
        end: [0, 7, 0],
      }),
    };
  };
  const basePart: ILoftComposition.IPart = makeShell("base", 0.8);
  const cutPart: ILoftComposition.IPart = makeShell("cut", 0.8);
  const diffNode: ILoftComposition.IBlend = {
    type: "difference",
    radius: 0.4,
    detail: 0.4,
    children: [basePart, cutPart],
  };
  const nx: number = 0.99;
  const ny: number = Math.sqrt(1 - nx * nx);
  const baseReading: ILoftComposition.IReading = {
    distance: 0,
    hold: 1,
    fold: 0,
    parts: [{ part: basePart, weight: 1, reading: { distance: 0, normal: [1, 0, 0], vertices: [0, 1, 2], shares: [1, 0, 0] } }],
  };
  const cutReading: ILoftComposition.IReading = {
    distance: 0.3,
    hold: 1,
    fold: 0,
    parts: [{ part: cutPart, weight: 1, reading: { distance: 0.3, normal: [nx, ny, 0], vertices: [0, 1, 2], shares: [1, 0, 0] } }],
  };
  const centre: ILoftComposition.IReading = cutLoftReading(baseReading, cutReading, 0.4, 0.4);
  assert.ok(centre.distance > 0.3 && centre.distance + cutReading.distance > 0.6);

  const side: number = 0.42;
  const halfDiag: number = (Math.sqrt(3) / 2) * side;
  const explicit = findActiveBlendDetail(
    diffNode,
    side,
    halfDiag,
    0.8,
    1.4,
    (sub) => (sub === basePart ? baseReading : sub === cutPart ? cutReading : centre),
  );
  assert.equal(explicit, 0.4);

  // Call-local shared-solid dedup in `readLoftComposition`: evaluating
  // `cut(0.4, union(6, body, lid), cut(0, cut, lid))` must read `lid`'s BVH once, not twice,
  // while preserving bit-exact distance against an unshared copy of `lid`.
  let lidSlabReads: number = 0;
  const countedLid: ILoftComposition.IPart = {
    ...lid,
    solid: {
      ...lid.solid,
      get nodeSlabs(): Float64Array | undefined {
        ++lidSlabReads;
        return lid.solid.nodeSlabs;
      },
    },
  };
  const earCutShared: ILoftComposition = {
    type: "difference",
    radius: EDGE,
    children: [
      { type: "union", radius: JOIN, children: [ball("body", BODY!), countedLid] },
      { type: "difference", radius: 0, children: [ball("cut", CUT!), countedLid] },
    ],
  };
  const lidCopy: ILoftComposition.IPart = {
    ...lid,
    solid: { ...lid.solid },
  };
  const earCutSeparate: ILoftComposition = {
    type: "difference",
    radius: EDGE,
    children: [
      { type: "union", radius: JOIN, children: [ball("body", BODY!), lid] },
      { type: "difference", radius: 0, children: [ball("cut", CUT!), lidCopy] },
    ],
  };
  const probe: AutoMovieVector3Tuple = onLid(0.45);
  const directReadsBefore: number = lidSlabReads;
  const singleReading = readLoftComposition(countedLid, probe[0], probe[1], probe[2])!;
  const singleReads: number = lidSlabReads - directReadsBefore;
  lidSlabReads = 0;
  const sharedReading = readLoftComposition(earCutShared, probe[0], probe[1], probe[2])!;
  const sharedReads: number = lidSlabReads;
  const separateReading = readLoftComposition(earCutSeparate, probe[0], probe[1], probe[2])!;
  assert.equal(sharedReading.distance, separateReading.distance);
  assert.equal(sharedReads, singleReads, `expected repeated solid to be read once (${sharedReads} vs ${singleReads})`);
  assert.ok(Math.abs(singleReading.distance) < 0.05);
});

test("a separated union needs one triangle search beyond the root boxes", () => {
  for (const count of [4, 8]) {
    const children = Array.from({ length: count }, (_, i) => ball(String(i), [0, 0, 80 * i]));
    const tree: ILoftComposition = { type: "union", radius: 0, children };
    const searched = new Map<ILoftComposition.IPart, ILoftWindingEvidence>();
    const read = readLoftComposition(tree, 0, 11, 0, Infinity, searched);
    const exhaustive = children.map((part) => readLoftComposition(part, 0, 11, 0)!.distance);
    assert.equal(read!.distance, Math.min(...exhaustive));
    assert.deepEqual([...searched.keys()], [children[0]]);
  }
});
