import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import { readState } from "./readState";
import { solveSteps } from "./solveSteps";
import { stateProblem } from "./stateProblem";

interface ICase {
  readonly name: string;

  /** Three links on parallel hinges, metres. */
  readonly lengths: readonly [number, number, number];

  /** Height of the tip straight over the first hinge, metres. */
  readonly height: number;
}

const CASES: readonly ICase[] = [
  { name: "arm", lengths: [0.5, 0.5, 0.25], height: 0.8 },
  { name: "crane", lengths: [12, 9, 5], height: 15 },
];

/**
 * The three hinge angles that put the tip at its height with the last link tilted, by the law
 * of cosines on the first two links. The elbow stays on one side for both tilts.
 */
function anglesAt({ lengths: [a, b, c], height }: ICase, tilt: number): Float64Array {
  const turn: number = (tilt * Math.PI) / 180;
  const [up, aside]: [number, number] = [height - c * AutoMovieGeometryMath.cos(turn), -c * AutoMovieGeometryMath.sin(turn)];
  const elbow: number = -AutoMovieGeometryMath.acos((up * up + aside * aside - a * a - b * b) / (2 * a * b));
  const shoulder: number = AutoMovieGeometryMath.atan2(aside, up) - AutoMovieGeometryMath.atan2(b * AutoMovieGeometryMath.sin(elbow), a + b * AutoMovieGeometryMath.cos(elbow));
  return Float64Array.of(shoulder, elbow, turn - shoulder - elbow).map((one: number): number => (one * 180) / Math.PI);
}

/**
 * The tip already stands at its place, and only the attitude of the last link is missed.
 *
 * @param wanted Attitude that is asked, degrees. The start has the same one with the other sign.
 * @param distance Tolerance of the place, metres.
 */
function state(one: ICase, wanted: number, distance: number): { readonly problem: IPoseProblem; readonly at: (tilt: number) => IPoseState } {
  const open = { type: "open" } as const;
  const stated = stateBodies({
    bodies: [{ rig: drawChain(one.name, one.lengths.map((length) => ({ length }))), fixed: true }],
    statements: [{
      type: "goal", id: "tip", when: { type: "moment", at: { type: "instant", id: "start" } },
      aim: {
        type: "frame", in: { type: "world" }, frame: { type: "body", body: one.name, frame: "tip" },
        tolerance: { distance, angle: 0.01 },
        hold: {
          x: open, y: { type: "held", value: one.height }, z: { type: "held", value: 0 },
          turnX: { type: "held", value: wanted }, turnY: open, turnZ: open,
        },
      },
    }],
  });
  const asked = askPose(stated);
  const posed = (tilt: number) => ({ bodies: asked.near.bodies.map((body) => ({ ...body, values: anglesAt(one, tilt) })) });
  const problem: IPoseProblem = stateProblem({ ...asked, near: posed(-wanted) });
  return { problem, at: (tilt) => readState(problem, posed(tilt)) };
}

describe("A pose that already meets one row of a rank turns on along the curve of that row", (): void => {
  for (const one of CASES)
    test(`the last link of the ${one.name} turns while its tip keeps its place`, (): void => {
      // The place is far tighter than the way that one step bends, so each step leaves it.
      const { problem, at } = state(one, 20, 1e-12);
      const missed = ({ misses }: IPoseState): number => Math.max(...misses.map(({ most }) => most));
      // The asked pose exists, and the start lacks nothing but the attitude: 40 degrees at 0.01 each.
      assert.ok(missed(at(20)) <= 1, `witness ${missed(at(20))}`);
      const start: IPoseState = at(-20);
      assert.ok(Math.abs(missed(start) - 4000) < 1, `start ${missed(start)}`);
      const { state: found, rounds, stopped } = solveSteps(problem, start, problem.props.rounds);
      assert.ok(missed(found) <= 1, `missed ${missed(found)} after ${rounds} rounds`);
      assert.equal(stopped, "settled");
    });
});

test("a wish that the slopes promise but no step improves is undecided and not the nearest", (): void => {
  for (const one of CASES) {
    // No sum of these lengths is finer than their rounding, so the place cannot be met. Yet its slopes say it can.
    const { problem } = state(one, 20, 1e-20);
    const { stopped, answers } = acceptStaged(AutoMovieKinematicsPoseSolve.solve(problem.props));
    assert.equal(stopped, "stalled", one.name);
    const open = answers.map(({ outcome }) => outcome).filter(({ type }) => type !== "met");
    assert.ok(open.length > 0, one.name);
    for (const outcome of open)
      assert.ok(outcome.type === "undecided" && outcome.termination === "stalled", `${one.name}: ${JSON.stringify(outcome)}`);
  }
});
