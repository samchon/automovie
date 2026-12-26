import type { IAutoMovieRigComfort, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { goalOnValue } from "../test/trial/goalOnValue";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { settleJoint } from "./settleJoint";
import { solvePose } from "./solvePose";

describe("A joint of which nothing but its own value is asked", (): void => {
  const wish = (value: number, spread: number, rank: number = 10): IAutoMovieStagingStatement => ({
    ...goalOnValue({ id: `at ${value} by ${rank}`, at: atMoment("start"), body: "hand", of: "joint-1", axis: "turn", value, spread }), rank,
  });

  /** Ask for the first of two hinges, which turns from 0 to 90 degrees. */
  const ask = (
    statements: readonly IAutoMovieStagingStatement[],
    at: number,
    comfort?: IAutoMovieRigComfort,
  ): AutoMovieKinematicsPoseSolve.IProps => {
    const base: AutoMovieKinematicsPoseSolve.IProps = askPose(stateBodies({
      bodies: [{
        fixed: true,
        rig: drawChain("hand", [{ length: 0.1, freedom: { range: { least: 0, most: 90 }, rest: 10, ...(comfort === undefined ? {} : { comfort }) } }, { length: 0.1 }]),
      }],
      statements,
    }));
    return {
      ...base,
      part: { ...base.part, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }] },
      near: { bodies: base.near.bodies.map((one) => ({ ...one, values: Float64Array.of(at, 25) })) },
      costs: Float64Array.of(comfort === undefined ? 1 : 1e-6), habits: Int32Array.from(comfort === undefined ? [] : [0]),
    };
  };
  const EASY: IAutoMovieRigComfort = { type: "square", below: 2, above: 1 };

  test("stands where a search would leave it, with the same answers and limits", (): void => {
    for (const [name, question, value] of [
      ["it is there already", ask([wish(30, 3)], 30), 30],
      ["from below it goes to the nearer border", ask([wish(30, 3)], 12), 27],
      ["its comfort draws it to the border beside its rest", ask([wish(30, 3)], 30, EASY), 27],
      ["its rest lies within the borders", ask([wish(12, 5)], 14, EASY), 10],
      ["two wishes leave what they share", ask([wish(30, 3), wish(36, 4, 20)], 50), 33],
      ["the range ends before the wish does", ask([wish(88, 4)], 95), 90],
    ] as const) {
      const known: AutoMovieKinematicsPoseSolve.ISolved | null = settleJoint(question);
      assert.ok(known !== null, name);
      const searched: AutoMovieKinematicsPoseSolve.ISolved = acceptStaged(solvePose(question));
      const [own, other] = [known, searched].map(({ pose }) => Array.from(pose.bodies[0]!.values));
      assert.equal(own![1], 25, name);
      assert.ok(Math.abs(own![0]! - value) < 1e-3, `${name}: ${own![0]}`);
      assert.ok(Math.abs(own![0]! - other![0]!) < 1e-3, `${name}: ${own![0]} and ${other![0]}`);
      const told = ({ answers, limits, stopped, eased }: AutoMovieKinematicsPoseSolve.ISolved): unknown =>
        [answers.map(({ statement, pair, part, outcome }) => [statement, pair, part, outcome.type]), limits, stopped, eased];
      assert.deepEqual(told(known), told(searched), name);
      assert.equal(known.rounds, 0, name);
    }
  });

  test("is left to a search when no value serves all or more is asked", (): void => {
    const far = ask([wish(200, 1)], 30);
    const tip = ask([wish(30, 3), wishFrame({ id: "tip", of: onBody("hand", "tip"), hold: { y: 0.15 } })], 30);
    const both = ask([wish(30, 3)], 30);
    const turning = ask([wish(30, 3)], 30);
    const still = { x: 0, y: 0, z: 0 };
    for (const [name, question] of [
      ["behind the range", far],
      ["apart from each other", ask([wish(30, 3), wish(60, 3, 20)], 30)],
      ["beside a place", tip],
      ["with another joint", { ...both, part: { ...both.part, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }] } }],
      ["with its rate", { ...turning, near: { bodies: turning.near.bodies.map((one) => ({ ...one, rates: Float64Array.of(0, 0), velocity: { linear: still, angular: still } })) } }],
    ] as const)
      assert.equal(settleJoint(question), null, name);
  });
});
