import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryQuaternion as Q } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import type { ISeparationHalfSpace } from "./ISeparationHalfSpace";
import type { ISeparationSet } from "./ISeparationSet";
import { createSeparation } from "./createSeparation";
import { prepareSeparationSet } from "./prepareSeparationSet";

const STILL = { x: 0, y: 0, z: 0, w: 1 };
const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const sphere = (radius: number, position: IAutoMovieVector3 = at(0, 0, 0)): IAutoMoviePhysicalShape =>
  ({ id: "ball", material: "skin", transform: { position, rotation: STILL }, kind: "sphere", radius });
const slab = (x: number, y: number, z: number): IAutoMoviePhysicalShape =>
  ({ id: "slab", material: "skin", transform: { position: at(0, 0, 0), rotation: STILL }, kind: "box", halfExtents: at(x, y, z) });
const ground = (height: number, rotation = STILL): ISeparationHalfSpace =>
  ({ kind: "half-space", transform: { position: at(0, height, 0), rotation } });
const placed = (...places: IAutoMovieVector3[]): Float64Array =>
  Float64Array.from(places.flatMap(({ x, y, z }) => [x, y, z, 0, 0, 0, 1]));
const near = (actual: number, expected: number): void =>
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} is not ${expected}`);
const nearPoint = (actual: IAutoMovieVector3, expected: IAutoMovieVector3): void => {
  near(actual.x, expected.x);
  near(actual.y, expected.y);
  near(actual.z, expected.z);
};
const names = (set: ISeparationSet, list: readonly number[] = set.pairs.map((_, i) => i)): string[] =>
  list.map((i) => `${set.pairs[i]!.first.body}${set.pairs[i]!.first.bone}-${set.pairs[i]!.second.body}${set.pairs[i]!.second.bone}`);

/** Four balls of 0.1 on the bones a, b, c and d. */
const chain: ISeparationSet.IBody = {
  bones: ["a", "b", "c", "d"],
  segments: ["a", "b", "c", "d"].map((bone) => ({ bone, shapes: [sphere(0.1)] })),
  joints: [{ parent: "a", child: "b" }, { parent: "b", child: "c" }, { parent: "c", child: "d" }],
  collisionExclusions: [{ a: "d", b: "b" }],
};

describe("prepareSeparationSet", () => {
  it("pairs a body's own parts without joints and declared exclusions", () => {
    assert.deepEqual(names(prepareSeparationSet({ bodies: [chain], gap: () => 0 })), ["0a-0c", "0a-0d"]);
  });

  it("pairs every part of two bodies and drops the pairs a caller declines", () => {
    const pair = { bones: ["a", "b"], segments: chain.segments.slice(0, 2), joints: chain.joints!.slice(0, 1) };
    const set = prepareSeparationSet({ bodies: [pair, pair],
      gap: (first, second) => first.bone === "b" && second.bone === "b" ? null : 0.02 });
    assert.deepEqual(names(set), ["0a-1a", "0a-1b", "0b-1a"]);
    assert.deepEqual(set.pairs.map(({ gap }) => gap), [0.02, 0.02, 0.02]);
  });

  it("lists the pairs inside the gap and the band and still reads the others", () => {
    const set = prepareSeparationSet({ bodies: [chain], gap: (_, { bone }) => bone === "c" ? -0.01 : 0.05 });
    // The gaps are 0.1 for a-c and 0.3 for a-d.
    const frames = [placed(at(0, 0, 0), at(9, 0, 0), at(0.3, 0, 0), at(0, 0.5, 0))];
    assert.deepEqual(names(set, set.near(frames, 0.1)), []);
    assert.deepEqual(names(set, set.near(frames, 0.12)), ["0a-0c"]);
    assert.deepEqual(names(set, set.near(frames, 0.26)), ["0a-0c", "0a-0d"]);
    assert.deepEqual(names(set, set.near(frames, 0.26, ({ second }) => second.bone === "c")), ["0a-0d"]);
    const out = createSeparation();
    set.read(1, frames, out);
    near(out.distance, 0.3);
    nearPoint(out.pointB, at(0, 0.4, 0));
    set.read(1, [placed(at(0, 0, 0), at(9, 0, 0), at(0.3, 0, 0), at(0, 70, 0))], out);
    near(out.distance, 69.8);
  });

  it("lists by depth when the gap allows an overlap", () => {
    const set = prepareSeparationSet({ bodies: [chain], gap: () => -0.05 });
    const frames = (x: number): Float64Array[] => [placed(at(0, 0, 0), at(9, 0, 0), at(x, 0, 0), at(0, 9, 0))];
    assert.deepEqual(names(set, set.near(frames(0.149), 0)), ["0a-0c"]);
    assert.deepEqual(names(set, set.near(frames(0.151), 0)), []);
  });

  it("lets the nearest shape speak for its bone", () => {
    const limb = { bones: ["limb"], segments: [{ bone: "limb", shapes: [sphere(0.1), sphere(0.2, at(1, 0, 0)), sphere(0.1, at(2, 0, 0))] }] };
    const prop = { bones: ["prop"], segments: [{ bone: "prop", shapes: [sphere(0.1, at(0, 3, 0)), sphere(0.1)] }] };
    const set = prepareSeparationSet({ bodies: [limb, prop], gap: () => 0 });
    const out = createSeparation();
    set.read(0, [placed(at(0, 0, 0)), placed(at(1.2, 0.5, 0))], out);
    near(out.distance, Math.hypot(0.2, 0.5) - 0.3);
  });

  it("reads a flat sole on a floor at its middle, from either side", () => {
    const foot = { bones: ["foot"], segments: [{ bone: "foot", shapes: [slab(0.05, 0.02, 0.12)] }] };
    const floor = { bones: ["floor"], segments: [{ bone: "floor", shapes: [ground(0.1)] }] };
    const out = createSeparation();
    for (const lift of [0.3, 0, -0.03]) {
      const frames = [placed(at(0.4, 0.12 + lift, 0.2)), placed(at(0, 0, 0))];
      prepareSeparationSet({ bodies: [foot, floor], gap: () => 0 }).read(0, frames, out);
      near(out.distance, lift);
      nearPoint(out.normal, at(0, -1, 0));
      nearPoint(out.pointA, at(0.4, 0.1 + lift, 0.2));
      nearPoint(out.pointB, at(0.4, 0.1, 0.2));
      const reversed = prepareSeparationSet({ bodies: [floor, foot], gap: () => 0 });
      reversed.read(0, [frames[1]!, frames[0]!], out);
      near(out.distance, lift);
      nearPoint(out.normal, at(0, 1, 0));
      nearPoint(out.pointA, at(0.4, 0.1, 0.2));
      assert.equal(reversed.near([frames[1]!, frames[0]!], 0.1).length, lift < 0.1 ? 1 : 0);
    }
  });

  it("reads a sloping half space that its body carries", () => {
    const ball = { bones: ["ball"], segments: [{ bone: "ball", shapes: [sphere(0.1)] }] };
    const slope = { bones: ["origin", "slope"], segments: [{ bone: "slope", shapes: [ground(0, Q.prepareAxisAngle(at(0, 0, 1))(30))] }] };
    const out = createSeparation();
    prepareSeparationSet({ bodies: [ball, slope], gap: () => 0 })
      .read(0, [placed(at(0, 2, 0)), placed(at(5, 5, 5), at(0, 1, 0))], out);
    // The plane through (0, 1, 0) leans by 30 degrees about z.
    near(out.distance, Math.cos(Math.PI / 6) - 0.1);
    nearPoint(out.normal, at(0.5, -Math.cos(Math.PI / 6), 0));
  });

  it("makes no pair of two half spaces", () => {
    const floor = { bones: ["floor"], segments: [{ bone: "floor", shapes: [ground(0)] }] };
    assert.equal(prepareSeparationSet({ bodies: [floor, floor], gap: () => 0 }).pairs.length, 0);
  });

  it("refuses a segment that the placement does not hold", () => {
    assert.throws(() => prepareSeparationSet({ bodies: [{ ...chain, bones: ["a", "b"] }], gap: () => 0 }), RangeError);
  });

  it("keeps exact half-space separation and pruning for a capsule at a 2^54 local origin", () => {
    const origin: number = powerOfTwo(54);
    const farCapsule: IAutoMoviePhysicalShape = {
      id: "far_capsule",
      material: "skin",
      kind: "capsule",
      halfLength: 1,
      radius: 0.125,
      transform: { position: at(0, origin, 0), rotation: STILL },
    };
    const limb: ISeparationSet.IBody = {
      bones: ["limb"],
      segments: [{ bone: "limb", shapes: [farCapsule] }],
    };
    const floor: ISeparationSet.IBody = {
      bones: ["floor"],
      segments: [{ bone: "floor", shapes: [ground(origin - 2)] }],
    };
    const frames: Float64Array[] = [placed(at(0, 0, 0)), placed(at(0, 0, 0))];
    const set = prepareSeparationSet({ bodies: [limb, floor], gap: () => 0 });
    const out = createSeparation();
    set.read(0, frames, out);
    // Lower tip sits at origin - 1 - 0.125 above ground at origin - 2 -> 0.875 m (not 1.875 m).
    near(out.distance, 0.875);
    nearPoint(out.normal, at(0, -1, 0));
    assert.equal(out.only, true);
    assert.deepEqual(set.near(frames, 1.0), [0]);
    assert.deepEqual(set.near(frames, 0.5), []);

    const reversed = prepareSeparationSet({ bodies: [floor, limb], gap: () => 0 });
    reversed.read(0, frames, out);
    near(out.distance, 0.875);
    nearPoint(out.normal, at(0, 1, 0));
    assert.equal(out.only, true);
    assert.deepEqual(reversed.near(frames, 1.0), [0]);
    assert.deepEqual(reversed.near(frames, 0.5), []);

    // Cancelling bone translation (-origin) with local centre (+origin) over ground at y = -2.
    const lowFloor: ISeparationSet.IBody = {
      bones: ["floor"],
      segments: [{ bone: "floor", shapes: [ground(-2)] }],
    };
    const cancelledSet = prepareSeparationSet({ bodies: [limb, lowFloor], gap: () => 0 });
    const cancelledFrames: Float64Array[] = [placed(at(0, -origin, 0)), placed(at(0, 0, 0))];
    cancelledSet.read(0, cancelledFrames, out);
    near(out.distance, 0.875);
    assert.equal(out.only, true);
  });
});
