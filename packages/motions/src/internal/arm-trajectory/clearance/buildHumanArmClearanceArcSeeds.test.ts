import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { armTrajectoryReading as fixture } from "../../test/motions/armTrajectoryReading";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import type { IContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import { prepareHumanArmTrajectoryLinks } from "../kinematics/prepareHumanArmTrajectoryLinks";
import { prepareHumanArmTrajectoryEvaluate } from "../solver/prepareHumanArmTrajectoryEvaluate";
import { buildHumanArmClearanceArcSeeds } from "./buildHumanArmClearanceArcSeeds";

test("routes around a body corner inside the palm between surface probes", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(body, "left");
  const times: number[] = [0, 1, 2];
  const frames: IAutoMovieMotionHumanArmGeometry.IFrame[] = times.map(
    (): IAutoMovieMotionHumanArmGeometry.IFrame => fixture.frame(setup, 0, [], 1 / 16),
  );
  // The near corner of the obstacle lies 1/64 m inside the palm.
  const part: number = body.tangle.parts.length;
  frames[1]!.shapes = [{
    bone: "fixture:external",
    part,
    pose: {
      position: fixture.point(5 / 64),
      rotation: AutoMovieCoreQuaternion.identity(),
    },
    shape: fixture.sphere(1 / 32),
    centre: fixture.point(5 / 64),
    radius: 1 / 32,
  }];
  frames[1]!.body = [{
    point: fixture.point(3 / 64),
    bone: "fixture:external",
    part,
    corner: 0,
  }];
  const context: IContext = {
    ...fixture.context([setup], [frames], times, false),
    open: false,
  };
  const seed: number[][][] = [times.map((): number[] => fixture.rest(setup))];
  const evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> =
    prepareHumanArmTrajectoryEvaluate(context, [false, true, false]);
  const evaluation: IEvaluation = evaluate(seed);
  assert.equal(evaluation.placement.term, "embedded");
  const arcs: number[][][][] = [...buildHumanArmClearanceArcSeeds(context, seed, evaluation)];
  assert.ok(arcs.some((arc: number[][][]): boolean => !evaluate(arc).obstructed[1]));
  for (const arc of arcs) {
    assert.deepEqual(arc[0]![0], seed[0]![0]);
    assert.deepEqual(arc[0]![2], seed[0]![2]);
  }

  const resting: IContext = { ...context, lying: (): boolean => true };
  const rested: IEvaluation = prepareHumanArmTrajectoryEvaluate(
    resting,
    [false, true, false],
  )(seed);
  assert.equal([...buildHumanArmClearanceArcSeeds(resting, seed, rested)].length, 0);
});

test("prepares obstacle readers only for the three arc probes", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = fixture.setup(body, "left");
  const times: number[] = [0, 1, 2, 3, 4, 5, 6];
  const frames: IAutoMovieMotionHumanArmGeometry.IFrame[] = times.map(
    (): IAutoMovieMotionHumanArmGeometry.IFrame => fixture.frame(setup, 0, [1 / 128], 1 / 16),
  );
  frames[3]!.shapes = [{
    bone: "fixture:external",
    part: body.tangle.parts.length,
    pose: {
      position: fixture.point(-5 / 64),
      rotation: AutoMovieCoreQuaternion.identity(),
    },
    shape: fixture.sphere(1 / 8),
    centre: fixture.point(-5 / 64),
    radius: 1 / 8,
  }];
  const context: IContext = { ...fixture.context([setup], [frames], times, false), open: false };
  const seed: number[][][] = [times.map((): number[] => fixture.rest(setup))];
  const evaluation: IEvaluation = prepareHumanArmTrajectoryEvaluate(context, times.map(
    (k: number): boolean => k === 3,
  ))(seed);
  assert.ok(evaluation.placement.value > 0);
  const prepared: number[] = [];
  const arcs: ReturnType<typeof buildHumanArmClearanceArcSeeds> = buildHumanArmClearanceArcSeeds({
    ...context,
    linksOf: (a: number, frame: IAutoMovieMotionHumanArmGeometry.IFrame): ReturnType<typeof prepareHumanArmTrajectoryLinks> => {
      const k: number = frames.indexOf(frame);
      prepared.push(k);
      return prepareHumanArmTrajectoryLinks(context, a, k);
    },
  }, seed, evaluation);
  assert.deepEqual(prepared, []);
  arcs.next();
  assert.deepEqual(prepared, [2, 3, 4]);
  Array.from(arcs);
  assert.deepEqual(prepared, [2, 3, 4]);
});
