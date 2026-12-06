import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/** A contact retains its effector when the supporting person, prop or site is absent. */
export async function test_motions_perform_display_missing_support(): Promise<void> {
  const supports: IAutoMovieMotionHumanContactWindow.ISupport[] = [
    { kind: "person", type: "bone", subject: "partner", bone: "hips" },
    { kind: "prop", subject: "missing" },
    { kind: "prop", subject: "box", point: "handle" },
  ];
  const performance = new AutoMovieMotionHumanPerformance({
    seed: "missing-support",
    performers: [{
      subject: "actor",
      body: await humanFixtureBody("m-average"),
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    props: [{
      subject: "box",
      frame: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {},
    }],
    composition: AutoMovieMotionHumanChain.subject("actor").play({
      name: "stand",
      params: { hold: 1 },
      template: (context): IAutoMovieMotionHumanPrepared => ({
        ...AutoMovieMotionHumanEveryday.stand(context),
        contacts: supports.map((support) => ({
          kind: "bear",
          part: "rightHand",
          start: 0,
          end: 1,
          support,
        })),
      }),
    }).node,
  });
  const result = performance.frame({
    people: [{ subject: "actor", contacts: true }],
  });
  assert.ok(result.success);
  const pairs = result.value(0.5).people[0]?.contacts?.active;
  assert.ok(pairs);
  assert.deepEqual(
    pairs.map((pair) => pair.support.geometry),
    [
      { type: "unavailable", reason: "missingSubject" },
      { type: "unavailable", reason: "missingSubject" },
      { type: "unavailable", reason: "missingSite" },
    ],
  );
  for (const pair of pairs) assert.notEqual(pair.effector.geometry.type, "unavailable");
}
