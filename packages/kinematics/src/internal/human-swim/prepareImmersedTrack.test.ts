import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type { IAutoMovieSkeleton } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IRig } from "../performance/retainedRigs";
import { prepareImmersedTrack } from "./prepareImmersedTrack";

type Immersed = Extract<IHumanAction.Part, { type: "immersed" }>;

const skeleton: IAutoMovieSkeleton = { id: "body", bones: [
  { bone: "hips", parent: null, rest: { ...Transform.identity(), translation: { x: 0, y: 1, z: 0 } }, constraint: null },
] };
const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
const rig: IRig = { human: true, skeleton, resolve: (pose) => K.indexResolvedBones(resolve(pose)),
  sites: new Map(), parents: new Map([["hips", null]]) };
const action: IHumanAction = { parts: [], row: {
  action: "float", performer: "a", program: "float", occurrence: { root: "float", path: [], iterations: [] },
  role: null, overlay: null, entry: 0, interval: { start: 0, end: 2 },
  entryBase: "immersed", exitBase: "immersed", defaults: [], variations: [], requested: undefined,
  instants: [{ name: "start", filmSecond: 0 }, { name: "end", filmSecond: 2 }], events: [], decisive: 0,
} };
const props: Immersed["props"] = { start: "start", end: "end", water: { surface: 1.2 } };

function prepare(change: Partial<Immersed["props"]>) {
  return prepareImmersedTrack(action, { type: "immersed", props: { ...props, ...change } }, rig,
    { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, new Map([["start", 0], ["end", 2]]));
}

test("a passive float settles at the waterline", () => {
  const float = prepare({});
  assert.ok(float.success, float.success ? undefined : JSON.stringify(float.errors));
  assert.ok(nclose(float.value.at(0, false).root.position.y, 1.2, 1e-12));
  assert.deepEqual(float.value.airborne, [{ start: 0, end: 2 }]);
});

test("an immersion refuses by name what no law of the water reads", () => {
  for (const [field, change] of [
    ["speed", { speed: 0.5 }],
    ["density", { water: { surface: 1.2, density: 1025 } }],
    ["fins", { water: { surface: 1.2, fins: 0.4 } }],
  ] as const) {
    const refused = prepare(change);
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.value, field);
    assert.equal(refused.errors[0]!.kind, "service");
  }
});
