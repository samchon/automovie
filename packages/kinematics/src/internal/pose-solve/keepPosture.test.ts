import type { IAutoMovieResolvedPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { stateBodies } from "../test/stateBodies";
import { supportRig } from "../test/support/supportRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { beginPose } from "./beginPose";
import { keepPosture } from "./keepPosture";
import { readState } from "./readState";
import { solvePose } from "./solvePose";
import { solveSteps } from "./solveSteps";
import { stateProblem } from "./stateProblem";

/**
 * Thigh x, z, y, shank x, foot x, z, y in degrees, from a leg that stands as its keys say.
 *
 * @param missed Metres by which a weaker wish than that of the foot, but a stronger one than the keys, asks for another place.
 */
function bend(lowered: number, aside: number, hip: number, knee: number, foot: number = 0, missed: number = 0): Float64Array {
  const keys = [["leftThigh", hip], ["leftShank", knee], ["leftFoot", foot]] as const;
  const stated = stateBodies({
    // The hip stands 0.125 m beside the root, and the ankle 0.125 m above the sole.
    bodies: [{
      rig: supportRig(), fixed: true,
      place: { position: { x: aside, y: 1 - lowered, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
    statements: [
      wishFrame({
        id: "foot", rank: 100, of: onBody("pair", "leftFoot"),
        hold: { x: 0.125, y: 0.125, z: 0, turnX: 0, turnY: 0, turnZ: 0 },
      }),
      ...(missed === 0 ? [] : [wishFrame({ id: "beside", rank: 500, of: onBody("pair", "leftFoot"), hold: { z: missed } })]),
      ...keys.map(([of, value]) => ({
        ...goalOnValue({ id: of, at: { type: "instant", id: "start" }, body: "pair", of, axis: "x", value, spread: 0 }), rank: 1000,
      })),
    ],
    tolerance: { angle: 1 },
  });
  const asked = askPose({ ...stated, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1, 2, 3, 4, 5, 6) }] }, { rounds: 20 });
  const near: IAutoMovieResolvedPose = {
    bodies: asked.near.bodies.map((one) => ({ ...one, values: one.values.map((value, index) => [hip, 0, 0, knee][index] ?? value) })),
  };
  const solved = acceptStaged(solvePose({ ...asked, near }));
  const strays = solved.answers.flatMap(({ outcome, statement }) =>
    (outcome.type !== "met" && statement === stated.numbers.get("foot") ? [outcome.type] : []));
  assert.deepEqual(strays, [], `the foot after ${solved.rounds} rounds, ${solved.stopped}`);
  return solved.pose.bodies[0]!.values;
}

describe("Wishes for joints that contradict a contact", (): void => {
  test("a sideways pin needs the whole joint only when the straight leg must shorten", () => {
    const drop = Math.sqrt(0.875 * 0.875 - 0.1 * 0.1);
    for (const [height, folds] of [[drop, false], [0.735, true]] as const) {
      const stated = stateBodies({
        bodies: [{ rig: supportRig(), fixed: true }],
        statements: [
          wishFrame({
            id: "pin", rank: 100, of: onBody("pair", "leftFoot"),
            hold: { x: 0.225, y: -height, z: 0 },
          }),
          ...["leftThigh", "leftShank", "leftFoot"].map((of) => ({
            ...goalOnValue({
              id: of, at: { type: "instant", id: "start" }, body: "pair", of, axis: "x", value: 0, spread: 0,
            }),
            rank: 1000,
          })),
        ],
      });
      const problem = stateProblem(askPose({
        ...stated, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1, 2, 3, 4, 5, 6) }],
      }));
      const start = readState(problem, beginPose(problem));
      const first = problem.ranks.findIndex(({ phase, rank }) => phase === 1 && rank === 100);
      const shared = keepPosture.beforeFold(problem, start, first);
      if (folds) {
        assert.ok(shared.posture);
        assert.equal(problem.ranks[shared.posture.rank]!.rank, 1000);
        assert.deepEqual([...shared.posture.weights.keys()], [1, 2, 5, 6]);
      } else assert.equal(shared, problem);
      assert.deepEqual([...problem.bodies[0]!.columns.subarray(0, 7)], [0, 1, 2, 3, 4, 5, 6]);
      assert.equal(shared.beyond, undefined);
    }
  });

  test("the first step counts the axes of a key it must break, even if the key holds at the start", () => {
    for (const direction of [-1, 1]) {
      const stated = stateBodies({
        bodies: [{ rig: supportRig(), fixed: true }],
        statements: [
          wishFrame({ id: "pin", rank: 100, of: onBody("pair", "leftFoot"), hold: { z: direction * 0.02 } }),
          {
            ...goalOnValue({
              id: "straight", at: { type: "instant", id: "start" }, body: "pair", of: "leftThigh", axis: "x", value: 0, spread: 0,
            }),
            rank: 1000,
          },
        ],
        tolerance: { angle: 1 },
      });
      // Only the thigh turns. Its first axis alone moves the ankle forward from rest.
      const problem = stateProblem(askPose({
        ...stated, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1, 2) }],
      }));
      const start = readState(problem, beginPose(problem));
      const found = solveSteps(problem, start, 1, undefined, true, true);
      assert.equal(found.rounds, 1);
      const posture = found.shared?.posture;
      assert.ok(posture);
      assert.equal(start.misses[posture.rank]!.most, 0);
      assert.deepEqual([...posture.weights.keys()], [1, 2]);
    }
  });

  test("a leg shares the contradiction in its plane and does not turn about its own length", (): void => {
    const [x, , y, knee, ankle, , turn] = bend(0.0175, 0.005, -4.4, 4.9);
    // Two bars of 0.375 and 0.5 m between a hip and an ankle that are 0.8575 m apart bend by 23.2 degrees.
    assert.ok(Math.abs(knee! - 23.2) <= 1, `knee ${knee}`);
    assert.ok(Math.abs(x! + 13) <= 1, `hip ${x}`);
    assert.ok(Math.abs(ankle! + 10.2) <= 1, `ankle ${ankle}`);
    assert.ok(Math.abs(y!) <= 1 && Math.abs(turn!) <= 1, `the leg turns by ${y}, the foot by ${turn}`);
  });

  // The ankle is 0.799 m below the hip, which bends the knee by 48.6 degrees where its key says 8.
  for (const [name, missed] of [["alone", 0], ["below a wish that is missed within its tolerance", 5e-4]] as const)
    test(`a leg far from its keys spends no round on turning, ${name}`, (): void => {
      const low: Float64Array = bend(0.076, 0, 0, 8, -8, missed);
      const told: string = low.join(" ");
      assert.ok(Math.abs(low[2]!) <= 1 && Math.abs(low[6]!) <= 1, told);
      assert.ok(Math.abs(low[3]! - 48.6) <= 1, told);
      // Two millimetres more take 0.7 degrees from the knee, and no joint goes another way there.
      bend(0.074, 0, 0, 8, -8, missed).forEach((value, joint) => assert.ok(Math.abs(value - low[joint]!) <= 3, `${told}, joint ${joint}: ${value}`));
    });

  test("a leg that its keys hold straight bends toward a foot aside and does not turn about its own length", (): void => {
    // The hip comes down by 0.14 m and 0.1 m aside, so 0.742 m are left between it and the ankle.
    for (const aside of [-0.1, 0.1]) {
      const low: Float64Array = bend(0.14, aside, 0, 0);
      const told: string = low.join(" ");
      assert.ok(Math.abs(Math.abs(low[3]!) - 64.8) <= 1, told);
      assert.ok(Math.abs(low[2]!) <= 10 && Math.abs(low[6]!) <= 10, told);
    }
  });

  test("a leg folded by its keys stretches for a foot far below and does not turn about its own length", (): void => {
    // The hip stands both bars above the ankle, where the keys fold the knee by a right angle.
    const low: Float64Array = bend(0, 0, 0, 90, -90);
    const told: string = low.join(" ");
    assert.ok(Math.abs(low[2]!) <= 1 && Math.abs(low[6]!) <= 1, told);
    // Bars that are a millimetre short of their full length bend by 5.5 degrees.
    assert.ok(low[3]! >= -1 && low[3]! <= 6, told);
  });
});
