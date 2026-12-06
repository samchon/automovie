import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A displayed site uses its live point or the posed affordance of the same id.
 *
 * Scenarios:
 *
 * 1. A prop-bound point supplies the site's world position at 0.25 s.
 * 2. At 0.75 s that point yields to the prop's posed affordance.
 * 3. Replaying 0.25 s restores the point without resampling posed material.
 */
export async function test_motions_perform_display_availability(): Promise<void> {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 2, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const site: IAutoMovieAffordance = {
    id: "marker",
    kind: "surface",
    extent: null,
    frame: {
      translation: { x: 0, y: 1, z: 0 },
      rotation: frame.rotation,
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const materialReads: number[] = [];
  const prop: IAutoMovieMotionHumanProp = {
    subject: "box",
    frame,
    points: {},
    affordances: [site],
    point: (_id: string) => (t: number) =>
      t < 0.5
        ? { point: { x: 5, y: 2, z: 0 }, normal: { x: 0, y: 1, z: 0 } }
        : undefined,
    poseAt(t) {
      materialReads.push(t);
      return {
        affordances: [
          {
            ...site,
            frame: { ...site.frame, translation: { x: 1, y: 1, z: 0 } },
          },
        ],
      };
    },
  };
  const performance = new AutoMovieMotionHumanPerformance({
    seed: "display-availability",
    performers: [
      {
        subject: "actor",
        body: await humanFixtureBody("m-average"),
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    props: [prop],
    composition: AutoMovieMotionHumanChain.subject("actor").play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 1, sway: 0 },
    }).node,
  });
  const demand = performance.frame({
    props: [{ subject: "box", sites: ["marker"] }],
  });
  assert.ok(demand.success);
  const readSingle = performance.site("box", "marker");
  const prior = materialReads.length;
  const early = demand.value(0.25).props[0]!.sites![0]!;
  const late = demand.value(0.75).props[0]!.sites![0]!;
  const replay = demand.value(0.25).props[0]!.sites![0]!;
  assert.deepEqual(materialReads.slice(prior), [0.75]);
  assert.ok(vclose(early.position, { x: 5, y: 2, z: 0 }, 1e-12));
  assert.ok(vclose(late.position, { x: 3, y: 1, z: 0 }, 1e-12));
  assert.ok(vclose(replay.position, early.position, 1e-12));
  assert.ok(vclose(readSingle(0.25).position, early.position, 1e-12));
  assert.ok(vclose(readSingle(0.75).position, late.position, 1e-12));
}
