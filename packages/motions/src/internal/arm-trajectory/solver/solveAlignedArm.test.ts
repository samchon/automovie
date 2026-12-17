import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { armPlannerAuthored } from "../../test/motions/armPlanner/armPlannerAuthored";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import type { IProblem } from "../human-arm-trajectory/IProblem";
import { prepareBoundedHumanArmKnotRates } from "../timing/prepareBoundedHumanArmKnotRates";
import type { IAlignedArmTrial } from "./IAlignedArmTrial";
import type { IHumanArmLaidTrajectoryRead } from "./IHumanArmLaidTrajectoryRead";
import { prepareAdmittedHumanArmTrajectory } from "./prepareAdmittedHumanArmTrajectory";
import { prepareHumanArmTrajectorySolved } from "./prepareHumanArmTrajectorySolved";
import { solveAlignedArm } from "./solveAlignedArm";

describe("solveAlignedArm", async () => {
  const body = await humanFixtureBody("m-average");
  const base = { pose: { skeleton: body.skeleton.id, root: null, joints: [] }, others: [] };
  const arm = armPlannerAuthored(body, "right");
  const rest: IAutoMovieMotionHumanArmClearance.IArm = {
    upper: [0, 25, 0],
    lower: [85, 0, -25],
    hand: [0, 10, 0],
  };
  const raised: typeof rest = { ...rest, lower: [96, 0, -25] };
  const times = [0, 1.25, 2, 3.25, 5];
  function lay(): IHumanArmLaidTrajectoryRead {
    const problem: IProblem = {
      body,
      times,
      bases: times.map(() => base),
      arms: [{
        side: "right", rest, guess: rest,
        sites: [undefined, armPlannerAuthored.wristSite(arm, base, rest), undefined,
          armPlannerAuthored.wristSite(arm, base, raised), undefined],
      }],
      ratio: () => 1,
    };
    return prepareAdmittedHumanArmTrajectory(problem, [[undefined, rest, undefined, raised, undefined]]).read;
  }
  function record(read: IHumanArmLaidTrajectoryRead) {
    const trial: IAlignedArmTrial = { mode: "record" };
    const solved = prepareHumanArmTrajectorySolved(read.context, prepareBoundedHumanArmKnotRates(read.context));
    const result = solveAlignedArm(trial, read, false, () => ({ success: true, value: solved(read.x) }));
    assert.ok(result.success && trial.check);
    trial.mode = "check";
    return { trial, solution: result.value };
  }

  test("admits once on the new constraints and preserves reverse and repeated seeks", () => {
    const { trial, solution } = record(lay());
    const read = lay();
    let evaluated = 0;
    const result = solveAlignedArm(trial, {
      ...read,
      evaluate: (...args) => {
        evaluated++;
        return read.evaluate(...args);
      },
    }, false, () => assert.fail("repeated solve"));
    assert.ok(result.success && evaluated > 0);
    for (const t of [2.75, 5, 3.25, 2, 1, 0, 2.75])
      assert.deepEqual(result.value.trajectories[0]!(t), solution.trajectories[0]!(t));
    assert.equal(trial.check, undefined);
  });

  test("discards the witness on a changed seed, clock, pace or stretch policy", () => {
    for (const key of ["seed", "clock", "pace", "stretch", "site"]) {
      const read = lay();
      const { trial, solution } = record(read);
      if (key === "seed") read.x[0]![1]![1]! += 1e-12;
      if (key === "site") read.problem.arms[0]!.sites[1]!.point.x += 1e-12;
      const next: IHumanArmLaidTrajectoryRead = key === "pace"
        ? { ...read, pace: [1, 2, 3, 4, 5] }
        : key === "clock"
          ? { ...read, problem: { ...read.problem, times: times.slice(1) } }
          : read;
      let fresh = 0;
      solveAlignedArm(trial, next, key === "stretch", () => {
        fresh++;
        return { success: true, value: solution };
      });
      assert.equal(fresh, 1, key);
      assert.equal(trial.check, undefined);
    }
  });

  test("uses the fresh verdict if the current evaluator rejects the old interpolant", () => {
    const { trial, solution } = record(lay());
    const read = lay();
    const result = solveAlignedArm(trial, {
      ...read,
      evaluate: (...args) => {
        const evaluation = read.evaluate(...args);
        return { ...evaluation, worst: { ...evaluation.worst, value: Infinity } };
      },
    }, false, () => ({ success: true, value: solution }));
    assert.ok(result.success);
    assert.equal(result.value, solution);
    assert.equal(trial.check, undefined);
  });
});
