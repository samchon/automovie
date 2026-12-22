import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity, AutoMovieGeometryKinematicsOperations as K } from "@automovie/geometry";
import type {
  IAutoMovieModelProducts,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import { prepareHaulForce } from "./prepareHaulForce";

type Input = Parameters<typeof prepareHaulForce>[0];

const rotation = { x: 0, y: 0, z: 0, w: 1 };
const zero: Vector = { x: 0, y: 0, z: 0 };
/** 60 kg at one metre over the root, which stands at (2, 0, 3). */
const rig: IRig = { parents: new Map(), sites: new Map(), segments: { mass: 60, segments: [
  { bone: "hips", mass: 60, centerOfMass: zero, shapes: [] }] } as unknown as IAutoMovieModelProducts.IHumanSegments };
const owner = { root: { position: { x: 2, y: 0, z: 3 }, rotation }, bones: K.indexResolvedBones([
  { bone: "hips", worldPosition: { x: 0, y: 1, z: 0 }, worldRotation: rotation, localRotation: rotation }]) } as unknown as Reader.ISubject;

function haul(push: Partial<Input["push"]>, rest: Partial<Omit<Input, "push">> = {}) {
  return prepareHaulForce({ rig, owner, mass: undefined, travel: zero, set: 1, start: 2, end: 4,
    hands: () => ({ x: 2, y: 1.2, z: 3.5 }), ...rest,
    push: { carrier: "cart", handles: [], direction: "push", resistance: { type: "force", newtons: 40 }, start: "start", end: "end", ...push } });
}
function force(...input: Parameters<typeof haul>) {
  const result = haul(...input);
  assert.ok(result.success && result.value);
  return result.value;
}

test("a carrier pushes back against its travel at the point between the hands", () => {
  const { start, acts, end, at } = force({ direction: "drag" }, { travel: { x: 3, y: 0.5, z: 0 },
    hands: (second) => ({ x: second, y: 1, z: 0 }) });
  assert.deepEqual([start, acts, end], [1, 2, 4]);
  assert.ok(vclose(at(3).newtons, { x: -40, y: 0, z: 0 }, 1e-12));
  assert.deepEqual(at(3).point, { x: 3, y: 1, z: 0 });
});

test("a carrier that stays is pressed away from the body and hauled towards it", () => {
  assert.ok(vclose(force({ direction: "push" }).at(2).newtons, { x: 0, y: 0, z: -40 }, 1e-12));
  for (const direction of ["pull", "drag"] as const)
    assert.ok(vclose(force({ direction }).at(2).newtons, { x: 0, y: 0, z: 40 }, 1e-12));
  const over = haul({}, { hands: () => ({ x: 2, y: 2, z: 3 }) });
  assert.equal(over.success, false);
});

test("a weight resists with all that rolls: the carrier, and a load in kilograms or as a share of the body", () => {
  const size = (load: number | { share: number }): number =>
    -force({ resistance: { type: "weight", coefficient: 0.05, load } }, { mass: 20 }).at(2).newtons.z;
  assert.ok(nclose(size(30), 0.05 * 50 * Gravity.STANDARD, 1e-12));
  assert.ok(nclose(size({ share: 0.5 }), 0.05 * 50 * Gravity.STANDARD, 1e-12));
  assert.equal(haul({ resistance: { type: "weight", coefficient: 0.05, load: 30 } }).success, false);
  assert.equal(haul({ resistance: { type: "weight", coefficient: 0.05, load: { share: 0.5 } } }, { mass: 20, rig: { ...rig, segments: undefined } }).success, false);
});

test("the lean is whole at the start when it was set before, and follows the balance of a pendulum when not", () => {
  const { share } = force({});
  assert.deepEqual([share(1), share(1.5), share(2), share(4)], [0, 0.5, 1, 1]);
  const late = force({}, { set: 2 });
  assert.equal(late.share(2), 0);
  // The mass centre is one metre up, so all but 1/e of the way is gone after 1 / sqrt(g).
  assert.ok(nclose(late.share(2 + 1 / Math.sqrt(Gravity.STANDARD)), 1 - Math.exp(-1), 1e-12));
});

test("nothing is stated where nothing resists or the body is not measured", () => {
  for (const result of [haul({ resistance: { type: "force", newtons: 0 } }), haul({}, { rig: { ...rig, segments: undefined } })])
    assert.deepEqual(result, { success: true, value: null });
});
