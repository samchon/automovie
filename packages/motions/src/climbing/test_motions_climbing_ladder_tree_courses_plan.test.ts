import {
  AutoMovieArchetypeLadder,
  AutoMovieArchetypeTree,
} from "@automovie/archetypes";
import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import {
  AutoMovieMotionHumanLadderTreeClimb,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * Pass the ladder and tree routes to Base on their fixed authored clocks.
 *
 * Scenarios:
 * 1. The rail route ends hanging from the selected rails.
 * 2. The tree route keeps two branch plants through the last second.
 * 3. A zero rung count preserves the Base route refusal.
 */
export async function test_motions_climbing_ladder_tree_courses_plan(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const ladder = AutoMovieMotionHumanObject.prop(
    "ladder",
    AutoMovieArchetypeLadder.create({
      kind: "fixed",
      rungs: 5,
      spacing: 0.3,
      width: 0.41,
      rungDiameter: 0.03,
    }),
    { at: { x: 0, y: 0, z: 0.35 }, yaw: 180, fixed: true },
  );
  const rail: AutoMovieMotionHumanLadderTreeClimb.ILadderClimb = {
    ladder: ladder.subject,
    rungs: 1,
    grips: "rails",
    seconds: 8,
  };
  const entered = motionActionContext(body, rail, {
    props: [ladder],
    tempo: 1.5,
  });
  const climbing: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanLadderTreeClimb.climbLadder(entered);
  assert.equal(climbing.end, rail.seconds);
  assert.equal(climbing.ends?.kind, "hanging");
  const grips = climbing.contacts.filter(
    ({ end, kind }) => end === 1 && kind === "grip",
  );
  assert.deepEqual(
    grips
      .map(({ part }) => part)
      .sort((a, b): number => (a < b ? -1 : a > b ? 1 : 0)),
    ["leftHand", "rightHand"],
  );
  assert.ok(grips.every(({ support }) => support.kind === "prop" &&
    support.subject === ladder.subject && /Rail(?:@|$)/.test(support.point ?? "")));
  assert.ok(climbing.events.some(({ name }) => name === "move1"));

  const tree = AutoMovieMotionHumanObject.prop(
    "oak",
    AutoMovieArchetypeTree.create({
      kind: "whiteOak",
      dbh: 1,
      branches: 1,
      branchHeight: 1.4,
      branchDiameter: 0.18,
    }),
    { at: { x: 0, y: 0, z: 0.8 }, yaw: 180, fixed: true },
  );
  const branch: AutoMovieMotionHumanLadderTreeClimb.ITreeClimb = {
    tree: tree.subject,
    to: 0,
    seconds: 8,
  };
  const ascending: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanLadderTreeClimb.climbTree(
      motionActionContext(body, branch, {
        // Face across the branch, with the first grip ahead of the body.
        at: { x: -body.measure.hand - body.measure.footLength / 2, y: 0, z: 0 },
        yaw: 90,
        props: [tree],
      }),
    );
  assert.equal(ascending.end, branch.seconds);
  assert.equal(ascending.ends?.kind, "standing");
  const plants = ascending.contacts.filter(
    ({ end, kind }) => end === 1 && kind === "plant",
  );
  assert.deepEqual(
    plants
      .map(({ part }) => part)
      .sort((a, b): number => (a < b ? -1 : a > b ? 1 : 0)),
    ["leftFoot", "rightFoot"],
  );
  assert.ok(plants.every(({ support }) => support.kind === "prop" &&
    support.subject === tree.subject && support.affordance === "branch0"));
  assert.ok(ascending.events.some(({ name }) => name === "move1"));

  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanLadderTreeClimb.climbLadder({
      ...entered,
      params: { ...rail, rungs: 0 },
    }),
  );
  assert.equal(refusal?.kind, "parameter");
  assert.equal(refusal?.axis, "route.rungs");
}
