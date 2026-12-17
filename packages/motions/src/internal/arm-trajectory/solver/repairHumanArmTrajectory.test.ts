import { nclose } from "@automovie/config";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { armTrajectoryReading as fixture } from "../../test/motions/armTrajectoryReading";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import type { IContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import type { IHumanArmTrajectoryReading } from "./IHumanArmTrajectoryReading";
import { prepareHumanArmTrajectoryEvaluate } from "./prepareHumanArmTrajectoryEvaluate";
import { repairHumanArmTrajectory } from "./repairHumanArmTrajectory";

test("a refused repair reads its nearest trial on the whole path apart from the refused path", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(body, "left");
  const times: number[] = [0, 1, 2, 3, 4];
  const frames: IAutoMovieMotionHumanArmGeometry.IFrame[] = times.map(
    (): IAutoMovieMotionHumanArmGeometry.IFrame => fixture.frame(setup, 0, []),
  );
  const context: IContext = {
    ...fixture.context([setup], [frames], times, false),
    open: false,
    speed: (): number => 1,
  };
  // A site a metre from the straight wrist, past the arm's reach.
  context.sites[0]![2] = {
    point: { x: 0, y: 0, z: 1 },
    contact: fixture.point(0),
    disc: 0,
  };
  const rest: number[] = fixture.rest(setup);
  const x: number[][][] = [times.map((): number[] => [...rest])];
  const evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> =
    prepareHumanArmTrajectoryEvaluate(context);
  const evaluation: IEvaluation = evaluate(x);
  const outcome: ReturnType<typeof repairHumanArmTrajectory> =
    repairHumanArmTrajectory(context, { read: { x, evaluate, evaluation } });
  assert.equal(outcome.reading, undefined);
  const nearest: IHumanArmTrajectoryReading | undefined = outcome.nearest?.();
  assert.ok(nearest !== undefined);
  // The trial reaches toward the site and stays refused; the path handed in
  // keeps its own reading.
  assert.ok(nearest.evaluation.placement.value < evaluation.placement.value);
  assert.ok(nearest.evaluation.placement.value > HUMAN_ARM_TRAJECTORY_TOLERANCE);
  assert.equal(evaluate(nearest.x).placement.value, nearest.evaluation.placement.value);
  assert.equal(evaluate(x).placement.value, evaluation.placement.value);
  for (const k of [0, 4])
    assert.ok(rest.every((q: number, d: number): boolean => Object.is(nearest.x[0]![k]![d], q)));
});

for (const mixed of [false, true])
  test(`repairs a sunken palm ${mixed ? "and a separate body collision" : "without any collider pair"}`, async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const setup: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(body, "left");
    // The long case exceeds the full-span fallback's 24-station limit.
    const times: number[] = Array.from({ length: mixed ? 25 : 5 }, (_, k: number): number => k);
    const frames: IAutoMovieMotionHumanArmGeometry.IFrame[] = times.map(
      (): IAutoMovieMotionHumanArmGeometry.IFrame => fixture.frame(setup, 0, []),
    );
    // The straight wrist is at the origin. The sphere's near pole is
    // 1/256 m beyond it along +Z, with no lateral error at the wrist.
    const depth: number = 1 / 256;
    const radius: number = 1 / 32;
    const centre: IAutoMovieVector3 = { x: 0, y: 0, z: depth - radius };
    const part: number = body.tangle.parts.length;
    frames[2]!.shapes = [{
      bone: "fixture:external",
      part,
      pose: { position: centre, rotation: AutoMovieCoreQuaternion.identity() },
      shape: fixture.sphere(radius),
      centre,
      radius,
    }];
    // A later body corner penetrates the hand sphere in a disjoint
    // interval. Its correction cannot move the earlier contact.
    const corner: IAutoMovieVector3 = centre;
    if (mixed) {
      const hand: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(setup, 0, [], radius);
      hand.body = [{ bone: "fixture:external", part, corner: 0, point: corner }];
      frames[10] = hand;
    }
    const context: IContext = {
      ...fixture.context([setup], [frames], times, false),
      open: false,
      speed: (): number => 1,
    };
    context.sites[0]![2] = {
      point: { x: 0, y: 0, z: depth },
      contact: fixture.point(0),
      disc: 1 / 64,
    };
    context.normals[0]![2] = { x: 0, y: 0, z: 1 };
    context.touched[0]![2] = 0;
    const rest: number[] = fixture.rest(setup);
    const x: number[][][] = [times.map((): number[] => [...rest])];
    const evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> =
      prepareHumanArmTrajectoryEvaluate(context);
    const evaluation: IEvaluation = evaluate(x);
    assert.ok(nclose(evaluation.lifts[0]![2]!.metres, -depth, 1e-12));
    assert.equal(evaluation.obstructed[2], false);
    assert.equal(evaluation.obstructed.some(Boolean), mixed);
    if (!mixed) assert.match(evaluation.placement.what, /leftHand.*inside its site/);
    const { reading } = repairHumanArmTrajectory(context, {
      read: { x, evaluate, evaluation },
    });
    assert.ok(reading);
    const checked: IEvaluation = evaluate(reading.x);
    assert.ok(checked.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE, checked.worst.what);
    const minimum: number = radius - HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;
    assert.ok(AutoMovieCoreVector3.distance(checked.placed[0]![2]!.wrist, centre) >= minimum);
    if (mixed)
      assert.ok(AutoMovieCoreVector3.distance(checked.placed[0]![10]!.wrist, corner) >= minimum);
    // Fixed endpoints and the gap between windows remain bit-identical.
    for (const k of mixed ? [0, 6, 24] : [0, 4])
      assert.ok(rest.every((q: number, d: number): boolean => Object.is(reading.x[0]![k]![d], q)));
  });
