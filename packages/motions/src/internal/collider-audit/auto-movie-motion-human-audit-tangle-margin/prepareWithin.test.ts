import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareExcess } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/prepareExcess";
import { prepareMotionHumanAuditDepths } from "../prepareMotionHumanAuditDepths";
import { prepareMotionHumanAuditProbes } from "../prepareMotionHumanAuditProbes";
import type { IReading } from "./IReading";
import { prepareWithin } from "./prepareWithin";

/** A cube's half size, metres. */
const HALF: number = 0.05;

/** How far the bar's lower edge lies inside the cube, metres. */
const DEPTH: number = 0.008;

/** The tolerance of the exact depth, metres. */
const ROUNDING: number = 1e-9;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

/** A box shape of the half extents at its segment's origin. */
function box(id: string, halfExtents: IAutoMovieVector3): IAutoMoviePhysicalShape {
  return {
    id,
    material: "skin",
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    kind: "box",
    halfExtents,
  };
}

/** A box's eight corners. */
function corners(h: IAutoMovieVector3): IAutoMovieVector3[] {
  const out: IAutoMovieVector3[] = [];
  for (const x of [-h.x, h.x]) for (const y of [-h.y, h.y]) for (const z of [-h.z, h.z]) out.push({ x, y, z });
  return out;
}

/**
 * Two segments of one body: a cube of 0.1 m (the chest) at the origin, and a
 * bar of 0.6 x 0.1 x 0.1 m (the right forearm) turned 45 degrees about its
 * length. Its lower edge runs along X `DEPTH` below the cube's top face, where
 * the bar's section is narrower than the cube, so no corner of either lies in
 * the other while the edge does.
 */
const CUBE: IAutoMovieVector3 = { x: HALF, y: HALF, z: HALF };
const BAR: IAutoMovieVector3 = { x: 0.3, y: HALF, z: HALF };
const SHAPES: readonly IAutoMoviePhysicalShape[] = [box("chest", CUBE), box("bar", BAR)];
const BONES: readonly AutoMovieHumanoidBone[] = ["chest", "rightLowerArm"];
const PARTS: IAutoMovieMotionHumanAuditTangleModel.IPart[] = [CUBE, BAR].map(
  (h: IAutoMovieVector3, i: number): IAutoMovieMotionHumanAuditTangleModel.IPart => {
    const radius: number = Math.hypot(h.x, h.y, h.z);
    return {
      bone: BONES[i]!,
      shapes: [SHAPES[i]!],
      probes: corners(h),
      surface: 8,
      centre: { x: 0, y: 0, z: 0 },
      radius,
      extent: radius,
      offset: 0,
    };
  },
);

/** The bar's height whose lower edge, its diamond section's apex, lies `DEPTH` into the cube. */
const CROSSING: number = HALF - DEPTH + HALF * Math.SQRT2;

/** The two segments with the bar's axis at `y`. */
function place(y: number): IAutoMovieMotionHumanColliders.IPlaced[] {
  const turn: number = Math.PI / 8;
  return [
    { bone: "chest", pose: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY }, shapes: [SHAPES[0]!] },
    {
      bone: "rightLowerArm",
      pose: { position: { x: 0, y, z: 0 }, rotation: { x: Math.sin(turn), y: 0, z: 0, w: Math.cos(turn) } },
      shapes: [SHAPES[1]!],
    },
  ];
}

/** The model of the two segments with both reference postures `reference`. */
function model(reference: IAutoMovieMotionHumanColliders.IPlaced[]): IAutoMovieMotionHumanAuditTangleModel.IModel {
  return {
    parts: PARTS,
    related: [
      [true, false],
      [false, true],
    ],
    arms: { left: [false, false], right: [false, true] },
    rest: reference,
    stance: reference,
    baseline: [0, 1, 2, 3].map((): Float64Array => new Float64Array(8)),
  };
}

/** The pairs of the readings. */
const pairs = (readings: readonly IReading[]) => readings.flatMap((r: IReading) => r.pair ?? []);

describe("prepareWithin", () => {
  const crossed: IAutoMovieMotionHumanColliders.IPlaced[] = place(CROSSING);
  const free: IAutoMovieMotionHumanAuditTangleModel.IModel = model(place(CROSSING + 1));

  test("binds neutral contact geometry only when a pair can meet", () => {
    let rests: number = 0;
    const read = prepareWithin({
      ...free,
      get rest(): IAutoMovieMotionHumanAuditTangleModel.IModel["rest"] {
        ++rests;
        return free.rest;
      },
    }, []);
    assert.deepEqual(pairs(read(place(CROSSING + 1), [])), []);
    assert.equal(rests, 0);
    const overlap = pairs(read(crossed, []));
    assert.equal(overlap.length, 1);
    const bound: number = rests;
    assert.ok(bound > 0);
    assert.deepEqual(pairs(read(crossed, [])), overlap);
    assert.equal(rests, bound);
  });

  test("keeps the deepest probe only when individual depths are not requested", () => {
    const cube: IAutoMovieMotionHumanColliders.IPlaced = crossed[0]!;
    const peak: ReturnType<ReturnType<typeof prepareMotionHumanAuditProbes>> =
      prepareMotionHumanAuditProbes(cube.shapes)(cube);
    const depths: ReturnType<ReturnType<typeof prepareMotionHumanAuditDepths>> =
      prepareMotionHumanAuditDepths(cube.shapes)(cube);
    const probes: IAutoMovieVector3[] = [
      { x: 0.02, y: 0, z: 0 },
      { x: 0, y: 0.04, z: 0 },
      { x: 0, y: 0, z: 0.08 },
    ];
    // The nearest faces are 30 and 10 mm away. The last point lies outside.
    assert.ok(Math.abs(peak(probes, cube) - 0.03) <= ROUNDING);
    assert.ok(Math.abs(peak(probes.slice(1), cube) - 0.01) <= ROUNDING);
    assert.ok(Math.abs(peak([...probes].reverse(), cube) - 0.03) <= ROUNDING);
    assert.ok(Math.abs(peak(probes, cube, 0.025) - 0.03) <= ROUNDING);
    assert.equal(peak(probes, cube, 0.035), 0);
    // A probe at the cube centre attains the limiting depth exactly.
    assert.ok(Math.abs(peak([cube.pose.position], cube, HALF) - HALF) <= ROUNDING);
    let reads: number = 0;
    const counted: IAutoMovieVector3 = {
      get x(): number { ++reads; return 0; },
      y: 0, z: 0,
    };
    // Even the cube's enclosing ball cannot contain a 10 cm radius.
    assert.equal(peak([counted], cube, 0.1), 0);
    assert.equal(reads, 0);
    assert.ok(Math.abs(peak([counted], cube, HALF) - HALF) <= ROUNDING);
    assert.equal(reads, 1);
    depths([counted], cube, new Float64Array(1));
    assert.equal(reads, 2);
    const room: Float64Array = new Float64Array(probes.length);
    const values: Float64Array = depths(probes, cube, room);
    for (const [index, expected] of [0.03, 0.01, 0].entries()) {
      assert.ok(Math.abs(values[index]! - expected) <= ROUNDING);
      if (expected > 0) assert.ok(room[index]! >= expected);
    }
  });

  test("keeps the sphere margin even outside a convex hull's box", () => {
    const cube: IAutoMovieMotionHumanColliders.IPlaced = crossed[0]!;
    const hull: IAutoMoviePhysicalShape = {
      id: "cube",
      kind: "hull",
      material: "skin",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
      points: corners(CUBE),
    };
    const x: number[] = [0.03, HALF, 0.08, 0.10];
    const room: Float64Array = new Float64Array(x.length);
    const depths: Float64Array = prepareMotionHumanAuditDepths([hull])(cube)(
      x.map((value) => ({ x: value, y: 0, z: 0 })),
      cube,
      room,
    );
    for (const [i, value] of x.entries()) {
      assert.ok(Math.abs(depths[i]! - Math.max(0, HALF - value)) <= ROUNDING);
      assert.ok(Math.abs(room[i]! - (Math.sqrt(3) * HALF - value)) <= ROUNDING);
    }
  });

  test("reads a face passing between another's corners by the exact depth the corner probes miss", () => {
    const depths = PARTS.map((part) => prepareMotionHumanAuditDepths(part.shapes));
    for (const [i, j] of [
      [0, 1],
      [1, 0],
    ] as const)
      assert.equal(prepareExcess(free, i, j)(crossed[i]!, depths[j]!(crossed[j]!)), 0);
    const [met, ...rest] = pairs(prepareWithin(free, [])(crossed, []));
    assert.deepEqual(rest, []);
    assert.equal(met!.a, "chest");
    assert.equal(met!.b, "rightLowerArm");
    assert.equal(met!.time, 0);
    assert.ok(Math.abs(met!.depth - DEPTH) <= ROUNDING);
  });

  test("reads segments a metre apart by their bounding spheres' gap, with no pair", () => {
    const [reading, ...rest] = prepareWithin(free, [])(place(CROSSING + 1), []);
    assert.deepEqual(rest, []);
    assert.equal(reading!.index, 1);
    assert.equal(reading!.apart, true);
    assert.equal(reading!.depth, 0);
    assert.ok(reading!.base > 0);
    assert.equal(reading!.pair, undefined);
  });

  test("reads the overlap both reference postures hold as the pair's reference, nothing beyond it", () => {
    assert.deepEqual(pairs(prepareWithin(model(crossed), [])(crossed, [])), []);
  });

  test("leaves a held exempt contact unread, reads only past a held allowance, and ignores one not held", () => {
    const exempt = (depth?: number) => [
      { holds: () => true, pairs: [["rightLowerArm", "chest"]] as const, ...(depth === undefined ? {} : { depth }) },
    ];
    assert.deepEqual(prepareWithin(free, exempt())(crossed, [true]), []);
    const [allowed] = pairs(prepareWithin(free, exempt(0.005))(crossed, [true]));
    assert.ok(Math.abs(allowed!.depth - (DEPTH - 0.005)) <= ROUNDING);
    assert.equal(pairs(prepareWithin(free, exempt())(crossed, [false])).length, 1);
  });

  test("selects fixed pairs once and applies the pose gate only to those pairs", (): void => {
    const selected: number[] = [];
    const omitted: ReturnType<typeof prepareWithin> = prepareWithin(free, [], (index: number): boolean => {
      selected.push(index);
      return false;
    });
    assert.deepEqual(selected, [1]);
    assert.deepEqual(omitted(crossed, [], (): never => assert.fail("excluded pair")), []);
    assert.deepEqual(omitted(crossed, []), []);
    assert.deepEqual(selected, [1]);
    const included: ReturnType<typeof prepareWithin> = prepareWithin(free, [], (index: number): boolean => index === 1);
    assert.equal(pairs(included(crossed, [])).length, 1);
    assert.deepEqual(included(crossed, [], (): boolean => false), []);
  });

  test("reads only the pairs the gate marks due", () => {
    const within = prepareWithin(free, []);
    const asked: number[] = [];
    assert.deepEqual(
      within(crossed, [], (index: number): boolean => {
        asked.push(index);
        return false;
      }),
      [],
    );
    assert.deepEqual(asked, [1]);
  });
});
