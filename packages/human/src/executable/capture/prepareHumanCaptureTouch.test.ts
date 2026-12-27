import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigPoseOperations as RigPose,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanInput,
  IAutoMovieRigPose,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../internal/test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_CAPTURE_TOUCHES } from "./HUMAN_CAPTURE_TOUCHES";
import { prepareHumanCaptureTouch } from "./prepareHumanCaptureTouch";
import { prepareHumanTouchLinks } from "./prepareHumanTouchLinks";

/** Metres within which the touch is asked. */
const NEAR: number = 0.0005;

const person: IAutoMovieHumanInput = {
  type: "human", id: "person", parameters: HUMAN_TEST_PEOPLE.averageMan.params,
};
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
const rig = compiler.model.product(person, { type: "rig" });
compiler.close();
assert.ok(rig.success);
const { sites, joints } = rig.value;
const poser: RigPose.IRigPoser = RigPose.prepareRigPoser({
  rig: rig.value, root: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
});
const touch = prepareHumanCaptureTouch(HUMAN_TEST_PEOPLE.averageMan.params);

/** A site on the rig alone, which knows nothing of the staging. */
function siteOf(values: readonly IAutoMovieRigPose.IValue[], id: string): { readonly point: IAutoMovieVector3; readonly normal: IAutoMovieVector3 } {
  const { on } = sites!.find((site) => site.id === id)!;
  assert.ok(on.type === "link");
  const { worldPosition, worldRotation } = RigPose.linkBones(poser.rig, poser.pose({ root: null, values }).frames)
    .find(({ bone }) => bone === on.id)!;
  return {
    point: V.add(worldPosition, Q.rotateVector(worldRotation, on.frame.position)),
    normal: Q.rotateVector(worldRotation, Q.rotateVector(on.frame.rotation, { x: 0, y: 1, z: 0 })),
  };
}

test("a palm lies on the cheek and on the chest of its own body, face to face", (): void => {
  const missed: string[] = [];
  for (const shown of [HUMAN_CAPTURE_TOUCHES["hand-on-cheek"], HUMAN_CAPTURE_TOUCHES["arm-across-chest"]]) {
    const values = touch(shown);
    const [on, by] = [siteOf(values, shown.on), siteOf(values, shown.by)];
    const gap: number = V.distance(on.point, by.point);
    const facing: number = V.dot(on.normal, by.normal);
    if (!(gap <= NEAR)) missed.push(`${shown.by} is ${gap} m from ${shown.on}`);
    if (!(facing < 0)) missed.push(`${shown.on} and ${shown.by} face alike (normal product ${facing})`);
  }
  assert.deepEqual(missed, []);
});

test("seated thighs meet at their inner sides and keep the bend of the seat", (): void => {
  const { on, by, from } = HUMAN_CAPTURE_TOUCHES["seated-thighs-together"];
  const values = touch(HUMAN_CAPTURE_TOUCHES["seated-thighs-together"]);
  const [left, right] = [siteOf(values, on), siteOf(values, by)];
  assert.ok(Math.abs(V.dot(V.subtract(right.point, left.point), left.normal)) <= NEAR);
  for (const { of, value } of from) if (of.endsWith("LowerLeg")) {
    const bend: number = values.find(({ coordinate }) => coordinate.of === of && coordinate.axis === "flexion")!.value;
    assert.ok(Math.abs(bend - value) <= 0.5, `${of} bends by ${bend}`);
  }
});

test("a place that no pose of the arm reaches still gives a pose", (): void => {
  const values = touch({ on: "rightForearm", by: "rightPalm", from: [], hold: {} });
  assert.deepEqual([...new Set(values.map(({ coordinate }) => coordinate.of))], ["rightHand"]);
  // A rotation of the wrist stays within one turn.
  assert.ok(values.every(({ value }) => Math.abs(value) <= 360));
  const forearm = siteOf(values, "rightForearm");
  const palm = siteOf(values, "rightPalm");
  assert.ok(V.distance(forearm.point, palm.point) > NEAR);
  assert.ok(Math.abs(V.dot(palm.normal, palm.normal) - 1) < 1e-9);
});

test("touches share the sites and parents of a person and keep only the two branches and explicit bends", (): void => {
  assert.ok(sites && joints);
  let siteReads: number = 0;
  let jointReads: number = 0;
  const links = prepareHumanTouchLinks({
    sites: sites.map((site) => ({ ...site, get id() { ++siteReads; return site.id; } })),
    joints: joints.map((joint) => ({ ...joint, get child() { ++jointReads; return joint.child; } })),
  });
  const palm = { on: "rightForearm", by: "rightPalm", from: [] } as const;
  assert.deepEqual([...links(palm)], ["rightHand"]);
  assert.deepEqual([...links({ ...palm, by: palm.on })], []);
  const thighs = HUMAN_CAPTURE_TOUCHES["seated-thighs-together"];
  assert.deepEqual([...links(thighs)].sort(), thighs.from.map(({ of }) => of).sort());
  assert.deepEqual([...links({ ...palm, by: palm.on, from: thighs.from })], thighs.from.map(({ of }) => of));
  assert.deepEqual([...links(palm)], ["rightHand"]);
  assert.equal(siteReads, sites.length);
  assert.equal(jointReads, joints.length);
});
