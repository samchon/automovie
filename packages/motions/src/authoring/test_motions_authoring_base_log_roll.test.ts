import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanLogRoll,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { prepareHumanCollidersLowest } from "../internal/collider-placement/bounds/prepareHumanCollidersLowest";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * A log roll travels on the floor and ends on the intended side.
 *
 * Scenarios:
 * 1. A left half turn crosses the ellipse's half perimeter and ends prone.
 * 2. A rightward destination snaps to the nearest supine finish.
 * 3. A standing entry and a fractional half-turn count are refused.
 */
export async function test_motions_authoring_base_log_roll(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const origin = { x: 0, y: 0, z: 0 };
  const standing = motionActionContext(body, {});
  const supine: IAutoMovieMotionHumanPosture = {
    ...standing.entry.posture,
    ...AutoMovieMotionHumanPose.lying({ yaw: 0, turn: 0 }),
    root: origin,
    limbs: {},
    joints: {},
  };
  const height = AutoMovieMotionHumanPose.prepareRest(standing, {
    support: { type: "surface", under: origin },
  })(supine);
  const context = motionActionContext(
    body,
    {},
    {
      posture: { ...supine, root: { ...origin, y: height } },
      base: { kind: "lying" },
      supports: [{ part: "back", kind: "lie", support: { kind: "ground" } }],
    },
  );
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const lowest = prepareHumanCollidersLowest(body);
  const entryPelvis = body.poseResolution.resolveMap(context.entry.pose)[
    AutoMovieEngineBoneIndex.hips
  ]!.worldPosition;
  const tolerance = AutoMovieEngineFilmTolerance.RIGID;

  // Integrate the true elliptical arc independently of the perimeter approximation.
  const a = body.measure.chestBreadth / 2;
  const b = body.measure.chestDepth / 2;
  const spacing = Math.PI / 128;
  let halfArc = 0;
  for (let i = 0; i < 128; ++i) {
    const t = (i + 0.5) * spacing;
    halfArc += spacing * Math.hypot(a * Math.sin(t), b * Math.cos(t));
  }
  const counted: IAutoMovieMotionHumanLogRoll = {
    type: "halfTurns",
    toward: "left",
    halfTurns: 1,
  };
  check(counted, halfArc, -1);
  check(
    {
      type: "to",
      toward: "right",
      to: { ...origin, x: entryPelvis.x - 1.25 * halfArc },
      end: "supine",
    },
    -2 * halfArc,
    1,
  );
  assert.throws(
    () => AutoMovieMotionHumanBase.prepareLogRoll(standing, counted),
    (error: unknown) =>
      error instanceof AutoMovieMotionHumanRefusal && error.kind === "base",
  );
  assert.throws(
    () =>
      AutoMovieMotionHumanBase.prepareLogRoll(context, {
        ...counted,
        halfTurns: 1.5,
      }),
    (error: unknown) =>
      error instanceof AutoMovieMotionHumanRefusal && error.axis === "halfTurns",
  );

  function check(
    props: IAutoMovieMotionHumanLogRoll,
    travel: number,
    faceUp: number,
  ): void {
    const { phases, base, part } = AutoMovieMotionHumanBase.prepareLogRoll(
      context,
      props,
    );
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [part],
      decisive: "rolled",
    });
    assert.equal(motion.ends?.kind, "lying");
    assert.deepEqual(
      motion.events.map(({ name }) => name),
      ["rolling", "rolled", "settled"],
    );
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const sample = (time: number) =>
      display(read(time, [], undefined, context.entry.posture));
    const last = phases.end - 1e-6;
    const end = sample(last);
    const bones = body.poseResolution.resolveMap(end);
    const pelvis = bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
    const outward = AutoMovieEngineQuaternion.rotateVector(end.root!.rotation, {
      x: 0,
      y: 0,
      z: 1,
    });
    let clearance = 0;
    for (let i = 0; i <= 20; ++i) {
      const shown = sample((last * i) / 20);
      clearance = Math.max(
        clearance,
        Math.abs(lowest(body.poseResolution.resolveMap(shown))),
      );
    }
    const along = pelvis.x - entryPelvis.x;
    const across = pelvis.z - entryPelvis.z;
    assert.ok(
      Math.abs(along - travel) <= tolerance &&
        Math.abs(across) <= tolerance &&
        faceUp * outward.y > 0.99 &&
        clearance <= tolerance,
      `expected travel ${travel} m toward ${props.toward}, got ${along} m along and ${across} m across, with ${clearance} m floor error and chest facing ${outward.y} up`,
    );
    assert.deepEqual(sample(last), end);
  }
}
