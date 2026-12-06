import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionBallistic,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidSocket,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanFlightFeetFirstWaterEntry } from "../internal/airborne-motion/prepareHumanFlightFeetFirstWaterEntry";
import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins the first displayed foot marker on a bounded water patch.
 *
 * Scenarios:
 * 1. An asymmetric shape puts the right foot first after a moving release.
 * 2. The key placement and its tangent agree with a uniformly accelerated flight.
 * 3. Inverted shapes, off-patch entry, off-patch stops and insufficient dry
 *    line-up clearance give typed refusals.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the rendered marker, its release and its admissible geometry.
 * @evidence contracts/development/testing.md#behavioral-verification The marker measurement reads a real motion carrier and the displayed posture is resolved independently by the public FK reader.
 * @evidence contracts/development/testing.md#independent-expectations The foot socket's displayed offset and the analytic acceleration predict both the crossing and its tangent.
 */
export async function test_motions_authoring_flight_feet_first_water_entry(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const height: number = 3.2;
  const release: number = 0.32;
  const gravity: number = 8;
  const velocity: IAutoMovieVector3 = { x: 0.6, y: 1.25, z: 1.05 };
  const context = motionActionContext(
    body,
    {},
    { at: { x: 0, y: height, z: 0 } },
  );
  const clock = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "push", length: release, fixed: true, event: false },
      { name: "air", length: 1, fixed: true, event: false },
    ],
  });
  const root: IAutoMovieVector3 = context.entry.posture.root;
  const end: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    root,
    velocity,
    release,
  );
  const rotation = AutoMovieEngineQuaternion.identity();
  const launch = AutoMovieMotionHumanPose.root(context, {
    frame: "world",
    phases: clock,
    keys: [
      { time: "start", root: { position: root, rotation }, velocity },
      { time: "air", root: { position: end, rotation }, velocity },
    ],
  });
  const below = AutoMovieMotionHumanAuthoring.over(context, [launch]);
  const shape: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    joints: { leftUpperLeg: [30, 0, 0], leftLowerLeg: [75, 0, 0] },
    limbs: {},
  };
  const props = {
    release,
    gravity,
    shape,
    support: { kind: "ground", height },
    water: { height: 0.25, x: [-2, 4], z: [-2, 4] },
  } as const;
  const measured: ReturnType<typeof prepareHumanFlightFeetFirstWaterEntry> =
    prepareHumanFlightFeetFirstWaterEntry(below, props, height, free);
  const { entry } = measured;
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const bonesAt = (posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones =>
    body.poseResolution.resolveMap(display(posture));
  const shown: IAutoMovieResolvedBones = bonesAt(entry.posture);
  const model: IAutoMovieResolvedBones = bonesAt(shape);
  const hipIndex: number = AutoMovieEngineBoneIndex.hips;
  const hipAtRelease: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    bonesAt(context.entry.posture)[hipIndex]!.worldPosition,
    velocity,
    release,
  );
  const feet = [
    "heelLeft",
    "soleLeft",
    "ballLeft",
    "toeLeft",
    "heelRight",
    "soleRight",
    "ballRight",
    "toeRight",
  ] as const;
  const soleHeight: number = Math.min(
    ...feet.map((name) => socket(model, name).y),
  );
  const drop: number = hipAtRelease.y + soleHeight - model[hipIndex]!.worldPosition.y - props.water.height;
  const duration: number = (velocity.y + Math.sqrt(velocity.y ** 2 + 2 * gravity * drop)) / gravity;
  const tolerance: number = 1e-6;

  TestValidator.predicate("the selected right-foot marker is at the first displayed crossing", (
    entry.foot === "rightFoot" &&
    nclose(entry.time, release + duration, tolerance) &&
    nclose(entry.point.y, props.water.height, tolerance) &&
    vclose(entry.point, socket(shown, entry.socket), tolerance) &&
    feet.every((name) => socket(shown, name).y >= props.water.height - tolerance) &&
    feet.slice(0, 4).every((name) => socket(shown, name).y > props.water.height + tolerance)
  ));
  TestValidator.predicate("the crossing has the analytic incoming hip velocity", (
    nclose(entry.bracket.start, entry.time, tolerance) &&
    nclose(entry.bracket.end, entry.time, tolerance) &&
    vclose(entry.velocity, { ...velocity, y: velocity.y - gravity * duration }, tolerance) &&
    vclose(entry.hips, shown[hipIndex]!.worldPosition, tolerance)
  ));

  const early: number = release + duration / 2;
  measured.certifyLineup(entry.hipsAt(early), early);
  TestValidator.equals(
    "a late dry line-up is refused",
    refusal(() => measured.certifyLineup(entry.hips, entry.time)),
    "line-up",
  );
  TestValidator.equals(
    "an inverted posture cannot qualify as feet first",
    refusal(() =>
      prepareHumanFlightFeetFirstWaterEntry(
        below,
        { ...props, shape: { ...shape, pitch: 180 } },
        height,
        free,
      ),
    ),
    "shape",
  );
  TestValidator.equals(
    "the crossing must lie on the finite patch",
    refusal(() =>
      prepareHumanFlightFeetFirstWaterEntry(
        below,
        { ...props, water: { ...props.water, x: [8, 9] } },
        height,
        free,
      ),
    ),
    "water",
  );
  TestValidator.equals(
    "a zero-width patch is refused",
    refusal(() =>
      prepareHumanFlightFeetFirstWaterEntry(
        below,
        { ...props, water: { ...props.water, x: [0, 0] } },
        height,
        free,
      ),
    ),
    "water",
  );
  TestValidator.equals(
    "drifting beyond the patch by the stop is refused",
    refusal(() =>
      measured.admitPatch(
        AutoMovieEngineVector3.addScaled(entry.posture.root, entry.velocity, 10),
        entry.time + 20,
      ),
    ),
    "water",
  );

  function socket(bones: IAutoMovieResolvedBones, name: AutoMovieHumanoidSocket): IAutoMovieVector3 {
    const site = body.surfaces.sockets[name];
    const bone = bones[AutoMovieEngineBoneIndex[site.bone]]!;
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, site.point),
    );
  }
}

function refusal(run: () => unknown): string | undefined {
  return captureRefusal(AutoMovieMotionHumanRefusal, run)?.axis;
}

/** Use the engine gate to supply the independent trajectory for the marker stage. */
const free: Parameters<typeof prepareHumanFlightFeetFirstWaterEntry>[3] = (release, origin, drop, velocity, gravity) => {
  const down: IAutoMovieVector3 = { x: 0, y: -gravity, z: 0 };
  const time: number = release + AutoMovieEngineMotionBallistic.prepareGate(
    down, 0, { centre: { ...origin, y: origin.y - drop }, normal: { x: 0, y: -1, z: 0 }, radius: 100 }, 10,
  )(origin, velocity)!;
  const read = AutoMovieEngineMotionBallistic.prepare({
    origin,
    velocity,
    gravity: down,
    radius: 0,
    start: release,
    end: time,
  }).at;
  const hit = read(time);
  return {
    time,
    hips: hit.position,
    velocity: hit.velocity,
    hipsAt: (second) => read(second).position,
  };
};
