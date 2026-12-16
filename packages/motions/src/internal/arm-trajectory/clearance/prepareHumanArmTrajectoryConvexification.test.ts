import { nclose } from "@automovie/config";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanQuadraticProgram,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePlaceHumanArm } from "../../arm-placement/preparePlaceHumanArm";
import { prepareReachableHumanArmShapes } from "../../arm-shape/prepareReachableHumanArmShapes";
import { motionHumanBody } from "../../test/human/motionHumanBody";
import { armTrajectoryReading as fixture } from "../../test/motions/armTrajectoryReading";
import type { IContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import type { ISwept } from "../human-arm-trajectory-sweep/ISwept";
import { HUMAN_ARM_TRAJECTORY_REACH } from "../kinematics/HUMAN_ARM_TRAJECTORY_REACH";
import { prepareHumanArmTrajectoryEvaluate } from "../solver/prepareHumanArmTrajectoryEvaluate";
import { prepareHumanArmTrajectoryJacobians } from "../solver/prepareHumanArmTrajectoryJacobians";
import { prepareHumanArmTrajectorySmooth } from "../solver/prepareHumanArmTrajectorySmooth";
import { prepareHumanArmTrajectoryConvexification } from "./prepareHumanArmTrajectoryConvexification";

test("linearises a transport's sweep against an obstacle neither end can reach", (): void => {
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup =
    fixture.setup(motionHumanBody("m-average"), "right");
  const radius: number = 1 / 32;
  const offset: number = 1 / 64;
  // A sphere whose centre lies 1/64 m below the wrist's straight path.
  const centre: IAutoMovieVector3 = { x: 0, y: -offset, z: 0 };
  const obstacle: IAutoMovieMotionHumanArmGeometry.IShape = {
    bone: "fixture:obstacle",
    part: setup.body.tangle.parts.length,
    shape: fixture.sphere(radius),
    pose: { position: centre, rotation: AutoMovieCoreQuaternion.identity() },
    centre,
    radius,
  };
  // The body carries the straight arm's wrist along the x axis from 2 m
  // before the obstacle to 2 m beyond it.
  const frames: IAutoMovieMotionHumanArmGeometry.IFrame[] = [-2, 2].map(
    (wrist: number): IAutoMovieMotionHumanArmGeometry.IFrame => ({
      ...fixture.frame(setup, wrist, [0], 1 / 128),
      shapes: [obstacle],
    }),
  );
  const rest: number[] = fixture.rest(setup);
  const context: IContext = {
    ...fixture.context([setup], [frames], [0, 1], false),
    reachable: [
      frames.map((frame: IAutoMovieMotionHumanArmGeometry.IFrame): number[] =>
        prepareReachableHumanArmShapes(frame, HUMAN_ARM_TRAJECTORY_REACH)(
          preparePlaceHumanArm(setup)(frame)(rest),
        ),
      ),
    ],
  };
  assert.deepEqual(context.reachable, [[[], []]], "the obstacle lies beyond both ends' reach");

  const x: number[][][] = [[rest, rest]];
  const at: IEvaluation = prepareHumanArmTrajectoryEvaluate(context)(x);
  const sweeps: readonly ISwept[] = at.swept[0]![0]!;
  assert.deepEqual(
    sweeps.map(({ shape, from, other }: ISwept): number[] => [shape, from, other]),
    [[0, 0, 1]],
    "one sweep of the only shape over the only step",
  );
  const probe: number = sweeps[0]!.probe;
  const probeRadius: number = at.placed[0]![0]!.probes[probe]![1];

  const rows: IAutoMovieMotionHumanQuadraticProgram.IRow[] =
    prepareHumanArmTrajectoryConvexification(
      context,
      prepareHumanArmTrajectorySmooth(context),
    )(x, at).rows.filter((row: IAutoMovieMotionHumanQuadraticProgram.IRow): boolean =>
      row.key?.startsWith("w|") === true,
    );
  assert.equal(rows.length, 1, "one sweep row");
  const row: IAutoMovieMotionHumanQuadraticProgram.IRow = rows[0]!;
  assert.equal(row.key, `w|0|0|${probe}|0`);
  // Only the later end is a variable: the waypoint's own coordinates.
  assert.deepEqual(
    row.index,
    context.free[0]!.map((_: number, f: number): number => f),
  );
  // The chord passes the centre at its midpoint, 1/64 m off, inside the
  // 1/32 m sphere: the probe's clearance is 1/64 - 1/32 - r against a zero
  // allowance, so the row asks the distance to gain 1/64 + r, millimetres.
  assert.ok(
    nclose(row.l, 1000 * (offset + probeRadius), 1e-9),
    `lower bound ${row.l} mm`,
  );
  assert.equal(row.u, Infinity);
  assert.ok(row.weight !== undefined && nclose(row.weight, 1, 0), `weight ${row.weight}`);
  // The distance grows along the sphere's outward normal, +y, and the
  // midpoint's motion is half the later end's: each coefficient is half the
  // later probe's y velocity per unit of its coordinate.
  const columns: readonly IAutoMovieVector3[] =
    prepareHumanArmTrajectoryJacobians(context)(x, at)[0]![1]!.probe(probe);
  assert.equal(row.coef.length, columns.length);
  for (const [f, column] of columns.entries())
    assert.ok(
      nclose(row.coef[f]!, column.y / 2, 1e-9 * Math.max(1, Math.abs(column.y))),
      `coefficient ${f}: ${row.coef[f]} against ${column.y / 2}`,
    );
});
