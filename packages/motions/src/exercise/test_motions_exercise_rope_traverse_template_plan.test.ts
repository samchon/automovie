import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanApparatus,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Keep the final grip through the authored hang after a traverse.
 *
 * Scenarios:
 * 1. A fixed transfer closes the entered grip as the other opens.
 * 2. The new grip continues through the settling cut.
 * 3. An empty transfer window refuses before preparing the course.
 */
export async function test_motions_exercise_rope_traverse_template_plan(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const posture: IAutoMovieMotionHumanPosture = {
    ...standing.entry.posture,
    root: { x: 0, y: 1, z: 0 },
    joints: {
      ...standing.entry.posture.joints,
      rightUpperArm: [118, 18, 0],
      leftUpperArm: [108, 0, 0],
      rightLowerArm: [94, 0, 0],
      leftLowerArm: [75, 0, 0],
    },
    limbs: {},
  };
  const bones = motionActionContext.prepareDisplay(body)(posture).bones;
  const first: IAutoMovieVector3 = AutoMovieMotionHumanObject.prepareGrip(body, { side: "right" })(
    bones,
  ).position;
  const rail: IAutoMovieMotionHumanProp = {
    subject: "bar",
    fixed: true,
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {
      first: { point: first, normal: { x: 0, y: 1, z: 0 } },
      second: {
        point: { ...first, x: first.x + 0.22 },
        normal: { x: 0, y: 1, z: 0 },
      },
    },
  };
  const params: AutoMovieMotionHumanApparatus.IRopeTraverse = {
    holds: [
      { type: "site", entity: rail.subject, site: "first" },
      { type: "site", entity: rail.subject, site: "second" },
    ],
    seconds: 1.5,
    hold: 0.2,
  };
  const context = motionActionContext(body, params, {
    posture,
    base: { kind: "hanging" },
    props: [rail],
    supports: [
      {
        part: "rightHand",
        kind: "grip",
        support: {
          kind: "prop",
          subject: rail.subject,
          point: "first",
          carries: false,
        },
      },
    ],
  });
  const plan = AutoMovieMotionHumanApparatus.ropeTraverse(context);
  assert.equal(plan.ends?.kind, "hanging");
  assert.equal(plan.decisive, "settle");
  assert.ok(nclose(plan.end, 1.7));
  for (const event of ["release1", "grasp2", "settle"])
    assert.equal(plan.events.find(({ name }) => name === event)?.time, 1.5);

  const [release, grasp] = plan.contacts;
  assert.equal(plan.contacts.length, 2);
  assert.ok(
    release?.part === "rightHand" && release.kind === "grip" && release.start === 0,
  );
  assert.ok(
    grasp?.part === "leftHand" && grasp.kind === "grip" && grasp.end === 1,
  );
  assert.equal(grasp.support.kind, "prop");
  assert.equal(grasp.support.point, "second");
  assert.ok(nclose(release.end * plan.end, 1.5));
  assert.ok(nclose(grasp.start * plan.end, 1.5));
  assert.equal(plan.interrupts.ropeTraverse?.[0]?.window.start, "settle");
  assert.deepEqual(plan.interrupts.ropeTraverse?.[0]?.keep, ["grip"]);

  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanApparatus.ropeTraverse({
      ...context,
      params: { ...params, seconds: 0 },
    }),
  );
  assert.equal(refusal?.kind, "parameter");
  assert.equal(refusal?.axis, "end");
}
