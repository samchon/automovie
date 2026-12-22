import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareGuide } from "../human-gait/prepareGuide";
import type { IClockFacts } from "../performance/IClockFacts";
import type { IRig } from "../performance/retainedRigs";
import { prepareForceClock } from "./prepareForceClock";

type Declared = Extract<IHumanAction.Part, { type: "answerForce" }>["props"];

// A mass centre 1 m over soles that reach 0.125 m to the front and to the back.
const MASS: number = 75;
const w: number = Math.sqrt(Gravity.STANDARD);
const identity: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };
const root: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: identity };

function bone(name: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], y: number, x: number = 0): IAutoMovieBone {
  return { bone: name, parent, rest: { ...Transform.identity(), translation: { x, y, z: 0 } }, constraint: null };
}
const skeleton: IAutoMovieSkeleton = { id: "body", bones: [
  bone("hips", null, 1),
  bone("leftUpperLeg", "hips", -0.1, 0.1), bone("rightUpperLeg", "hips", -0.1, -0.1),
  bone("leftLowerLeg", "leftUpperLeg", -0.4), bone("rightLowerLeg", "rightUpperLeg", -0.4),
  bone("leftFoot", "leftLowerLeg", -0.4), bone("rightFoot", "rightLowerLeg", -0.4),
] };
const solve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
const rig: IRig = {
  human: true, skeleton, resolve: (pose) => K.indexResolvedBones(solve(pose)),
  parents: new Map(skeleton.bones.map(({ bone: name, parent }) => [name, parent])),
  sites: new Map((["left", "right"] as const).flatMap((side) =>
    ([["sole", 0], ["heel", -0.125], ["ball", 0.075], ["toe", 0.125]] as const).map(([name, z]) =>
      [name + (side === "left" ? "Left" : "Right"),
        // The +Y of a site points out of the body, so down on a sole.
        { bone: `${side}Foot` as const, frame: { position: { x: 0, y: -0.1, z }, rotation: { x: 0, y: 0, z: 1, w: 0 } } }] as const))),
};
const bones = rig.resolve!({ skeleton: skeleton.id, root: null, joints: [] });
const facts: IClockFacts = {
  measures: [{ actor: "a", name: "footBreadth", value: 0.1 }],
  balances: [{ actor: "a", mass: MASS, center: { x: 0, y: 1, z: 0 },
    left: { x: 0.1, y: 0, z: 0 }, right: { x: -0.1, y: 0, z: 0 } }],
  stations: [],
};
function answer(declared: Partial<Declared>, place?: (id: string) => IAutoMovieRigidTransform | undefined) {
  return prepareForceClock({ part: { type: "answerForce", props: { start: "start", end: "end", ...declared } },
    facts, actor: "a", body: { rig, joints: [], bones }, frame: root, start: 0, ...(place && { place }) });
}
function accepted(declared: Partial<Declared>, place?: (id: string) => IAutoMovieRigidTransform | undefined) {
  const result = answer(declared, place);
  assert.ok(result.success, result.success ? "" : result.errors[0]!.reason);
  return result.value;
}
const world = (position: IAutoMovieVector3): IAutoMovieMotionFrameTarget => ({ type: "world", transform: { position, rotation: identity } });

test("a push goes away from its source, a world point, a world patch or the root of a partner", () => {
  const at: IAutoMovieVector3 = { x: 1, y: 1, z: 0 };
  const patch: IAutoMovieMotionFrameTarget = { type: "surfacePatch", of: { kind: "point", frame: "world", at },
    placement: { type: "offset", up: 0, out: 0 } };
  const palm: IAutoMovieMotionFrameTarget = { type: "site", entity: "partner", site: "palmRight" };
  const place = (id: string): IAutoMovieRigidTransform | undefined =>
    id === "partner" ? { position: { ...at, y: 0 }, rotation: identity } : undefined;
  for (const from of [world(at), patch, palm]) {
    const { answer: planned, push, events } = accepted({ push: { speed: 0.15, from } }, place);
    assert.equal(push, 0);
    assert.equal(planned!.fall, null);
    assert.deepEqual(events, []);
    const { position } = prepareGuide(planned!.plan.guide)(0.1);
    assert.ok(position.x < 0);
    assert.ok(nclose(position.z, 0, 1e-12));
  }
  assert.equal(answer({ push: { speed: 0.15, from: palm } }).success, false);
  assert.equal(answer({ push: { speed: 0.15, from: world({ x: 0, y: 1.5, z: 0 }) } }).success, false);
});

test("an impulse beyond every step is refused at the impulse, and falls where a fall is declared", () => {
  const refused = answer({ impulse: { x: 0, y: 0, z: 1500 } });
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors[0]!.segments, ["props", "impulse"]);
  const { answer: planned, seconds } = accepted({ impulse: { x: 0, y: 0, z: 1500 }, outcome: "fall" });
  assert.ok(vclose(planned!.fall!.direction, { x: 0, y: 0, z: 1 }, 1e-12));
  assert.ok(nclose(seconds, planned!.plan.seconds + planned!.fall!.topple.seconds, 1e-12));
  // The compiler keeps a plan by its content, so it holds data alone.
  assert.deepEqual(structuredClone(planned), planned);
  // Control: the soles hold a capture point 0.1 m ahead.
  assert.equal(accepted({ impulse: { x: 0, y: 0, z: 0.1 * w * MASS } }).answer!.fall, null);
});
