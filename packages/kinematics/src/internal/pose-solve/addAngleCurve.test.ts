import type { IAutoMovieRig, IAutoMovieStagingGoal, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import { addAngleCurve } from "./addAngleCurve";
import { movePose } from "./movePose";
import { readState } from "./readState";
import { solvePose } from "./solvePose";
import { stateProblem } from "./stateProblem";

const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** Bars that hang on each other by a joint with a yaw and a pitch. */
const armOf = (id: string, lengths: readonly number[]): IAutoMovieRig => drawChain(id, lengths.map((length) => ({
  length,
  motion: {
    type: "axes" as const,
    axes: ([["yaw", 0, 1, 0], ["pitch", 1, 0, 0]] as const).map(([name, x, y, z]) =>
      ({ id: name, motion: "turn" as const, direction: { x, y, z }, range: { least: -170, most: 170 }, rest: 0 })),
  },
})));

const angleGoal = (
  id: string,
  measure: Omit<Extract<Extract<IAutoMovieStagingGoal["aim"], { type: "measure" }>["measure"], { type: "angle" }>, "type">,
  more: Partial<IAutoMovieStagingGoal> = {},
): IAutoMovieStagingGoal => ({
  type: "goal", id, when: { type: "moment", at: { type: "instant", id: "start" } },
  aim: { type: "measure", within: { least: 0, most: 1 }, measure: { type: "angle", ...measure } }, ...more,
});

test.each([
  ["between axes of two bodies", onBody("other", "tip"), undefined],
  ["to a target that moves as well as the eye", { type: "aimed" as const, from: onBody("one", "tip"), axis: Z, toward: onBody("other", "tip") }, undefined],
  ["about an axis of the first frame", { type: "aimed" as const, from: onBody("one", "tip"), axis: Z, toward: onBody("other", "tip") }, { x: 0, y: 1, z: 0 }],
] as const)("the curve of an angle %s is the change of its slope", (_, b, about): void => {
  const stated = stateBodies({
    bodies: [
      { rig: armOf("one", [0.3, 0.2]), fixed: true },
      { rig: armOf("other", [0.4]), fixed: true, place: { position: { x: 0.9, y: 0.3, z: 0.7 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    ],
    statements: [angleGoal("looks", { a: onBody("one", "tip"), axisA: Z, b, axisB: Z, ...(about && { about }) })],
  });
  const asked = askPose(stated);
  const turned = { bodies: asked.near.bodies.map((one, body) => ({ ...one, values: Float64Array.from(body === 0 ? [14, 21, -9, 17] : [-12, 26]) })) };
  const problem: IPoseProblem = stateProblem({ ...asked, near: turned });
  const size: number = problem.freedoms.length;
  assert.equal(size, 6);
  const ask = problem.ground.asks.get(stated.numbers.get("looks")!)![0]!;
  assert.ok(ask.type === "measure" && ask.reader.type === "angle");
  const slopeAt = (step: Float64Array): Float64Array => {
    const rows = readState(problem, movePose(problem, turned, step)).rows.flat().filter((row) => row.ask === ask);
    assert.equal(rows.length, 1);
    return rows[0]!.change.map((change) => change * rows[0]!.tolerance * Math.PI / 180);
  };
  const here: IPoseState = readState(problem, turned);
  const matrix: readonly Float64Array[] = Array.from({ length: size }, () => new Float64Array(size));
  addAngleCurve(matrix, problem.freedoms, here.scene, ask.reader, 3);
  assert.ok(matrix.some((row) => row.some((bend) => Math.abs(bend) > 0.1)));
  const far: number = 1e-4;
  for (let one: number = 0; one < size; ++one) {
    const step = (way: number): Float64Array => Float64Array.from({ length: size }, (_, i) => (i === one ? way : 0));
    const [behind, ahead] = [slopeAt(step(-far)), slopeAt(step(far))];
    for (let other: number = 0; other < size; ++other) {
      const wanted: number = 3 * (ahead[other]! - behind[other]!) / (2 * far);
      assert.ok(Math.abs(matrix[one]![other]! - wanted) < 1e-5, `${one} and ${other}: ${matrix[one]![other]} in place of ${wanted}`);
    }
  }
});

test("an eye between two marks ends on the edge of the stronger one, nearest to the weaker one", (): void => {
  const eye = onBody("eye", "tip");
  const looks = (id: string, rank: number, at: IAutoMovieVector3): IAutoMovieStagingGoal =>
    angleGoal(id, { a: eye, axisA: Z, b: { type: "aimed", from: eye, axis: Z, toward: offsetFrom({ type: "world" }, at) }, axisB: Z }, { rank });
  const stated = stateBodies({
    bodies: [{ rig: armOf("eye", [0]), fixed: true }],
    statements: [looks("strong", 900, { x: 1, y: 0.4, z: 2 }), looks("weak", 1200, { x: -1.3, y: 0.1, z: 1.5 })],
  });
  const { answers, rounds, stopped, pose } = acceptStaged(solvePose(askPose(stated, { rounds: 20 })));
  const remains = (id: string): number => {
    const { outcome } = answers.find(({ statement }) => statement === stated.numbers.get(id))!;
    if (outcome.type === "met") return 0;
    assert.ok(outcome.type === "nearest" || outcome.type === "impossible", outcome.type);
    return outcome.remains.value;
  };
  // Both marks seen from the eye, and what the cone of the stronger one leaves of the way between them.
  const [one, other] = [[1, 0.4, 2], [-1.3, 0.1, 1.5]] as const;
  const [sizeOne, sizeOther] = [Math.hypot(...one), Math.hypot(...other)];
  const apart: number = Math.acos((one[0] * other[0] + one[1] * other[1] + one[2] * other[2]) / (sizeOne * sizeOther)) * 180 / Math.PI;
  const told = JSON.stringify({ rounds, stopped, values: Array.from(pose.bodies[0]!.values), apart, weak: remains("weak") });
  assert.equal(stopped, "settled", told);
  assert.ok(rounds < 20, told);
  assert.equal(remains("strong"), 0, told);
  // The weaker cone is 1 degree wide too, and the stronger one may use its tolerance of 0.1 degrees.
  assert.ok(Math.abs(remains("weak") - (apart - 2)) <= 0.11, told);
});
