import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { shareReach } from "../test/shareReach";
import { stateBodies } from "../test/stateBodies";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { beginPose } from "./beginPose";
import { readState } from "./readState";
import { searchPose } from "./searchPose";
import { solvePose } from "./solvePose";
import { stateProblem } from "./stateProblem";
import { tryDirect } from "./tryDirect";

/** Two bars of 0.45 m whose second joint stays on one side of straight, or on both when `side` is 0. */
function arm(side: -1 | 0 | 1): IAutoMovieRig {
  const range = side === 0 ? { least: -170, most: 170 } : side > 0 ? { least: 5, most: 160 } : { least: -160, most: -5 };
  return drawChain("arm", [{ length: 0.45 }, { length: 0.45, freedom: { range, rest: side * 80 } }]);
}

/** A pose of the arm in which its tip is wanted at a horizontal reach. */
function ask(rig: IAutoMovieRig, [lift, bend]: readonly [number, number], hold: { x?: number; y?: number; z: number }) {
  return askPose(stateBodies({
    bodies: [{ rig, fixed: true, values: [{ of: "joint-1", value: lift }, { of: "joint-2", value: bend }] }],
    statements: [wishFrame({ id: "ahead", of: onBody("arm", "tip"), hold })],
  }), { rounds: 20 });
}

describe("A folded two-link arm keeps its bend branch and reads every miss against its own wish", (): void => {
  // Both folds put the tip 0.52 m ahead of the shoulder at its height, so they mirror each other about the level.
  const nearest = shareReach(0.45, 0.85, 35, 110);
  for (const side of [1, -1] as const) {
    const begin: readonly [number, number] = side > 0 ? [35, 110] : [145, -110];
    const wanted: readonly [number, number] = side > 0
      ? [nearest.lift, nearest.bend]
      : [180 - nearest.lift, -nearest.bend];

    test(`the fold on side ${side} reaches 0.85 m by the least turns`, (): void => {
      const problem = stateProblem(ask(arm(side), begin, { z: 0.85 }));
      const { state, rounds } = tryDirect(problem, readState(problem, beginPose(problem), undefined, true), 20);
      assert.ok(state !== null && rounds <= 8, `${rounds} rounds`);
      assert.ok(state.misses.every(({ most }) => most <= 1), JSON.stringify(state.misses));
      const { values } = state.pose.bodies[0]!;
      near(values[0]!, wanted[0], 0.1, `${values.join(" ")}`);
      near(values[1]!, wanted[1], 0.1, `${values.join(" ")}`);
    });

    test(`a pose that already holds on side ${side} takes no round`, (): void => {
      const problem = stateProblem(ask(arm(side), wanted, { z: 0.85 }));
      const begun = readState(problem, beginPose(problem), undefined, true);
      const found = searchPose(problem);
      assert.equal(found.rounds, 0);
      assert.equal(found.stopped, "settled");
      assert.deepEqual(found.state.pose.bodies[0]!.values, begun.pose.bodies[0]!.values);
    });
  }

  test("the full length is found where the slopes along the arm vanish", (): void => {
    const found = searchPose(stateProblem(ask(arm(0), [35, 110], { x: 0, y: 0, z: 0.9 })));
    const [lift, bend] = found.state.pose.bodies[0]!.values;
    const told = `${lift} and ${bend}, ${found.stopped} after ${found.rounds} rounds`;
    assert.ok(found.state.misses.every(({ most }) => most <= 1), told);
    // A millimetre short of 0.9 m is a bend of 5.4 degrees between two bars of 0.45 m.
    near(bend!, 0, 5.5, told);
    near(lift! + bend! / 2, 90, 0.2, told);
    assert.equal(found.stopped, "settled", told);
  });

  test("a place 0.1 m beyond the arm is told as impossible and the arm stretches toward it", (): void => {
    const solved = acceptStaged(solvePose(ask(arm(0), [35, 110], { x: 0, y: 0, z: 1 })));
    const { values } = solved.pose.bodies[0]!;
    const told = `${values.join(" ")}, ${solved.stopped} after ${solved.rounds} rounds, ${JSON.stringify(solved.answers)}`;
    const lacks = solved.answers.flatMap(({ outcome }) => (outcome.type === "impossible" ? [outcome.remains.value] : []));
    assert.ok(lacks.length > 0, told);
    near(lacks[0]!, 0.1, 1e-9, told);
    near(values[0]!, 90, 0.5, told);
    near(values[1]!, 0, 0.5, told);
    assert.equal(solved.stopped, "settled", told);
  });
});
