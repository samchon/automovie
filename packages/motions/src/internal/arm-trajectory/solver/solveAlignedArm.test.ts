import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { armPlannerAuthored } from "../../test/motions/armPlanner/armPlannerAuthored";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import type { IProblem } from "../human-arm-trajectory/IProblem";
import type { solve } from "../human-arm-trajectory/solve";
import { prepareBoundedHumanArmKnotRates } from "../timing/prepareBoundedHumanArmKnotRates";
import type { IAlignedArmTrial } from "./IAlignedArmTrial";
import type { IHumanArmLaidTrajectoryRead } from "./IHumanArmLaidTrajectoryRead";
import { prepareAdmittedHumanArmTrajectory } from "./prepareAdmittedHumanArmTrajectory";
import { prepareArmRetry } from "./prepareArmRetry";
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
  const clock = [0, 1.25, 2, 3.25, 5];
  function lay(times: readonly number[] = clock): IHumanArmLaidTrajectoryRead {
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
    const result = solveAlignedArm(trial, read, "0:right", false, () => ({ success: true, value: solved(read.x) }));
    assert.ok(result.success && trial.checks);
    trial.mode = "check";
    return { trial, solution: result.value };
  }

  test("elbow retries keep only identical static refusals, with fresh diagnostics", () => {
    const retry = prepareArmRetry();
    const read = lay();
    let solves = 0;
    const fresh: typeof solve = (_build, _times, _laid, _warm, _stretches, told) => {
      ++solves;
      told!.flip = true;
      return { success: false, value: null, errors: [toHumanMotionError({
        kind: "reach", axis: "target", value: 1, reason: "blocked", fix: "move the obstruction",
      })] };
    };
    function attempt(input: IHumanArmLaidTrajectoryRead, warm = false) {
      const told = { flip: false };
      const result = retry(fresh, [
        () => input.problem, input.problem.times,
        { admitted: false, refused: "probe", trajectories: [], read: input },
        warm ? () => undefined : undefined, false, told,
      ]);
      assert.ok(!result.success && told.flip);
      return result.errors;
    }
    const first = attempt(read);
    const again = attempt(lay());
    assert.deepStrictEqual(first, again);
    assert.notEqual(first[0], again[0]);
    assert.equal(solves, 1);
    attempt(read, true);
    const changed = lay();
    changed.x[0]![1]![0]! += 1;
    attempt(changed);
    assert.equal(solves, 3);
    attempt(lay());
    assert.equal(solves, 3);
    // A lookup on a new grid observes live partner frames again.
    let reads = 0;
    const offGrid: typeof solve = (build, times, laid, warm, stretches, told) => {
      build([0, 0.125, 5]);
      ++reads;
      return fresh(build, times, laid, warm, stretches, told);
    };
    const dynamic = prepareArmRetry();
    for (let i = 0; i < 2; ++i)
      dynamic(offGrid, [
        () => read.problem, read.problem.times,
        { admitted: false, refused: "probe", trajectories: [], read },
        undefined, false, { flip: false },
      ]);
    assert.equal(reads, 2);
  });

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
    }, "0:right", false, () => assert.fail("repeated solve"));
    assert.ok(result.success && evaluated > 0);
    for (const t of [2.75, 5, 3.25, 2, 1, 0, 2.75])
      assert.deepEqual(result.value.trajectories[0]!(t), solution.trajectories[0]!(t));
    assert.equal(trial.checks, undefined);
  });

  test("discards the witness on a changed seed, clock, pace or stretch policy", () => {
    for (const key of ["seed", "clock", "pace", "stretch", "site", "group"]) {
      const read = lay();
      const { trial, solution } = record(read);
      if (key === "seed") read.x[0]![1]![1]! += 1e-12;
      if (key === "site") read.problem.arms[0]!.sites[1]!.point.x += 1e-12;
      const next: IHumanArmLaidTrajectoryRead = key === "pace"
        ? { ...read, pace: [1, 2, 3, 4, 5] }
        : key === "clock"
          ? { ...read, problem: { ...read.problem, times: clock.slice(1) } }
          : read;
      let fresh = 0;
      solveAlignedArm(trial, next, key === "group" ? "1:right" : "0:right", key === "stretch", () => {
        fresh++;
        return { success: true, value: solution };
      });
      assert.equal(fresh, 1, key);
      assert.equal(trial.checks, undefined);
    }
  });

  test("rechecks successive contact refinements on their own clocks and stops on a mismatch", () => {
    for (const mismatch of [false, true]) {
      const trial: IAlignedArmTrial = { mode: "record" };
      const order = [2, 2.25, 2.5].map((knot) => lay([0, 1.25, knot, 3.25, 5]));
      for (const read of order) {
        const solved = prepareHumanArmTrajectorySolved(read.context, prepareBoundedHumanArmKnotRates(read.context));
        solveAlignedArm(trial, read, "0:right", false, () => ({ success: true, value: solved(read.x) }));
      }
      trial.mode = "check";
      const fresh: number[] = [];
      for (const [i, read] of order.entries()) {
        if (mismatch && i === 1) read.x[0]![2]![1]! += 1e-10;
        const outcome = solveAlignedArm(trial, read, "0:right", false, () => {
          fresh.push(i);
          const solved = prepareHumanArmTrajectorySolved(read.context, prepareBoundedHumanArmKnotRates(read.context));
          return { success: true, value: solved(read.x) };
        });
        assert.ok(outcome.success);
        assert.deepEqual(outcome.value.state.x, read.x);
      }
      assert.deepEqual(fresh, mismatch ? [1, 2] : []);
      assert.equal(trial.checks, undefined);
    }
  });

  test("abandons a successful prefix as soon as a refinement refuses", () => {
    const read = lay();
    const { trial, solution } = record(read);
    trial.mode = "record";
    const refused = solveAlignedArm(trial, read, "0:right", false, () => ({
      success: false, errors: [], value: null,
    }));
    assert.ok(!refused.success);
    assert.equal(trial.checks, undefined);
    solveAlignedArm(trial, read, "0:right", false, () => ({ success: true, value: solution }));
    assert.equal(trial.checks, undefined);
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
    }, "0:right", false, () => ({ success: true, value: solution }));
    assert.ok(result.success);
    assert.equal(result.value, solution);
    assert.equal(trial.checks, undefined);
  });
});
