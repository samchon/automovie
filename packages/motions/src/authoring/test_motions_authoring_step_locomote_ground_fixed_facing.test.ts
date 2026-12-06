import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanStep } from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { stepLocomoteGroundChecks } from "../../../../tooling/test-runner/src/support/motions/stepLocomoteGroundChecks";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Keep a fixed yaw as the walker travels forward up an inclined route.
 *
 * Scenarios:
 *
 * 1. Travel along +Z with a yaw offset from the route. Finished soles
 *    align to the grade at the authored yaw and the heel and toe hold.
 * 2. A height callback for a flat floor preserves the fixed-facing walk.
 * 3. A lateral or backward heading, a bend, and a moving entry still refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the independent yaw, support checks and unsupported neighboring routes.
 * @evidence contracts/development/testing.md#behavioral-verification Reads measured landings and placed heel and toe sockets through the public Step and evaluator commands.
 * @evidence contracts/development/testing.md#independent-expectations The planar grade and authored yaw determine the final sole frame, and flat ground must preserve the original tracks within film tolerance.
 */
export async function test_motions_authoring_step_locomote_ground_fixed_facing(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const yaw: number = 12;
  const destination: IAutoMovieVector3 = { x: 0, y: 0, z: 1.5 };
  const route: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    mode: "walk",
    speed: 0.85,
    path: [destination],
    facing: { type: "yaw", yaw },
  };
  const angle: number = (10 * Math.PI) / 180;
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const normal: IAutoMovieVector3 = {
    x: 0,
    y: Math.cos(angle),
    z: -Math.sin(angle),
  };
  const grade: number = Math.tan(angle);
  const apron: number = 0.25;
  const height = (z: number): number => Math.max(0, z - apron) * grade;
  let reads: number = 0;
  const ground: IAutoMovieMotionGround = {
    height(_x, z) {
      ++reads;
      return height(z);
    },
    sample(_x, z) {
      ++reads;
      return { height: height(z), normal: z <= apron ? up : normal };
    },
  };
  const request: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    ...route,
    ground,
  };
  const measured: IAutoMovieMotionHumanStep.ILocomoteMeasure =
    AutoMovieMotionHumanStep.measureLocomote(context, request);
  assert.ok(measured.success, measured.success ? undefined : measured.reason);
  const planned: IAutoMovieMotionHumanStep.IPreparedLocomotion =
    AutoMovieMotionHumanStep.prepareLocomote(context, request);
  assert.ok(nclose(measured.duration, planned.end));
  for (const { point } of measured.footfalls)
    assert.ok(nclose(point.y, height(point.z), AutoMovieEngineFilmTolerance.SITE));
  const motion: IAutoMovieMotionHumanPrepared = stepLocomoteGroundChecks.place(
    context,
    planned,
  );
  const afterPreparation: number = reads;
  const sloped: (t: number) => IAutoMovieResolvedBones = stepLocomoteGroundChecks.prepareBones(
    context,
    motion,
  );
  const last: IAutoMovieResolvedBones = sloped(motion.end);
  for (const side of ["left", "right"] as const) {
    const { worldRotation } = last[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
    assert.ok(
      vclose(
        AutoMovieEngineQuaternion.rotateVector(worldRotation, up),
        normal,
        1e-3,
      ),
    );
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      worldRotation,
      { x: 0, y: 0, z: 1 },
    );
    const heading: number = (Math.atan2(forward.x, forward.z) * 180) / Math.PI;
    assert.ok(
      nclose(heading, yaw, AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE),
    );
  }
  stepLocomoteGroundChecks.assertPlantedFeet(body, motion, sloped, height);
  assert.equal(reads, afterPreparation);

  stepLocomoteGroundChecks.assertLevelEquivalent(context, route);

  const unsupported: readonly Partial<IAutoMovieMotionHumanStep.IMeasureLocomote>[] = [
    { facing: { type: "yaw", yaw: 90 } },
    { facing: { type: "yaw", yaw: 180 } },
    {
      path: [
        { x: 0, y: 0, z: 0.5 },
        { ...destination, x: 0.4 },
      ],
    },
    { entry: "moving" },
  ];
  for (const options of unsupported) {
    const result: IAutoMovieMotionHumanStep.ILocomoteMeasure =
      AutoMovieMotionHumanStep.measureLocomote(context, {
        ...request,
        ...options,
      });
    assert.ok(
      !result.success && result.kind === "parameter" && result.axis === "ground",
    );
  }
}
