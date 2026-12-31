import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { solvePose } from "./solvePose";

const DEGREE: number = 180 / Math.PI;

/** Solve one body from bent joints, and give what the wish lacks by the proof. */
function solve(
  rig: IAutoMovieRig,
  begins: readonly number[],
  statements: readonly IAutoMovieStagingStatement[],
  hip: number = 0,
  rounds: number = 20,
): AutoMovieKinematicsPoseSolve.ISolved {
  const stated: stateBodies.IStated = stateBodies({
    bodies: [
      { rig, fixed: true, place: { position: { x: 0, y: hip, z: 0 }, rotation: { x: hip === 0 ? 0 : 1, y: 0, z: 0, w: hip === 0 ? 1 : 0 } } },
      { rig: GROUND_RIG, fixed: true },
    ],
    statements,
  });
  const asked = askPose(stated, { rounds });
  const bent = { bodies: asked.near.bodies.map((one) => (one.body === 0 ? { ...one, values: Float64Array.from(begins) } : one)) };
  return acceptStaged(solvePose({ ...asked, near: bent }));
}

/** What the proof of a wish says that is missing. */
function lackOf({ answers }: AutoMovieKinematicsPoseSolve.ISolved): number {
  const proofs = answers.flatMap(({ outcome }) => (outcome.type === "impossible" ? [outcome.remains.value] : []));
  assert.ok(proofs.length > 0, JSON.stringify(answers));
  return proofs[0]!;
}

describe("A place that no pose can reach is told as such, and the chain stretches toward it at once", (): void => {
  for (const sign of [-1, 1]) {
    const rig = drawChain("lever", [
      { length: 2 },
      { length: 1, freedom: { range: sign < 0 ? { least: -180, most: 0 } : { least: 0, most: 180 } } },
    ]);
    const aim = (y: number) => wishFrame({ id: "pin", of: onBody("lever", "tip"), hold: { x: 0, y, z: 0 } });

    test(`the inner radius limits a fixed pair on side ${sign}`, (): void => {
      const solved = solve(rig, [0, sign * 45], [aim(0.5)]);
      const body = solved.pose.bodies[0]!;
      const told = `${body.values.join(" ")} after ${solved.rounds} rounds, ${JSON.stringify(solved.answers)}`;
      assert.deepEqual(body.root.position, { x: 0, y: 0, z: 0 });
      near(lackOf(solved), 0.5, 0.001, told);
      const miss = solved.answers.find(({ part }) => part === "y")!.outcome;
      assert.ok(miss.type === "impossible" && miss.against.length === 1, told);
      const limit = miss.against[0]!;
      assert.ok(limit.type === "limit" && limit.limit.unit === "m", told);
      near(limit.limit.value, 1, 0.001, told);
      assert.deepEqual(solved.answers.map(({ part, outcome }) => [part, outcome.type]),
        [["x", "met"], ["y", "impossible"], ["z", "met"]]);
      near(body.values[0]!, 0, 0.1, told);
      near(body.values[1]!, sign * 180, 0.1, told);
      assert.equal(solved.stopped, "settled", told);
      assert.ok(solved.rounds <= 1, told);
    });

    test(`the allowed bend returns through extension on side ${sign}`, (): void => {
      let values: readonly number[] = [0, sign * 45];
      for (const [index, y] of [2.99, 3, 2.99, 2.99].entries()) {
        const before = values;
        const solved = solve(rig, before, [aim(y)]);
        values = Array.from(solved.pose.bodies[0]!.values);
        const told = `${y} m, ${values.join(" ")} after ${solved.rounds} rounds`;
        assert.deepEqual(solved.answers.map(({ outcome }) => outcome.type), ["met", "met", "met"], told);
        near(values[1]!, sign * AutoMovieGeometryMath.acos((y * y - 5) / 4) * DEGREE, 0.1, told);
        const held = index === 3;
        if (held) assert.deepEqual(values, before);
        assert.ok(solved.rounds <= (held ? 0 : 1), told);
      }
    });
  }

  test("two bars stretch to a place 0.1 m beyond them from a bend of 0.1 rad", (): void => {
    const solved = solve(
      drawChain("arm", [{ length: 0.5 }, { length: 0.5 }]), [0, 0.1 * DEGREE],
      [wishFrame({ id: "far", of: onBody("arm", "tip"), hold: { x: 0, y: 1.1, z: 0 } })],
    );
    const told: string = `${solved.pose.bodies[0]!.values.join(" ")}, ${solved.stopped} after ${solved.rounds} rounds`;
    near(lackOf(solved), 0.1, 1e-9, told);
    for (const value of solved.pose.bodies[0]!.values) near(value, 0, 0.5, told);
    assert.equal(solved.stopped, "settled", told);
    assert.ok(solved.rounds <= 4, told);
  });

  test("a chain of 200 hinges stretches in no more rounds than a short one", (): void => {
    const lengths: readonly number[] = new Array<number>(200).fill(0.006);
    const [way, whole]: readonly [number, number] = [40 / DEGREE, 1.2];
    const solved = solve(
      drawChain("rope", lengths.map((length) => ({ length }))), lengths.map(() => 0.5),
      [wishFrame({ id: "far", of: onBody("rope", "tip"), hold: { y: (whole + 0.1) * AutoMovieGeometryMath.cos(way), z: (whole + 0.1) * AutoMovieGeometryMath.sin(way) } })],
    );
    const { values } = solved.pose.bodies[0]!;
    const told: string = `${values[0]} ${values[1]} ${values[100]} ${values[199]}, ${solved.stopped} after ${solved.rounds} rounds`;
    near(lackOf(solved), 0.1, 1e-9, told);
    assert.equal(solved.stopped, "settled", told);
    assert.ok(solved.rounds <= 8, told);
  });

  /** A leg whose joints all turn in one plane, with a last link of 0.125 m that ends in its sole or hoof. */
  const LEG: IAutoMovieRig = drawChain("leg", [{ length: 0.45 }, { length: 0.425 }, { length: 0.125 }]);

  test("a foot that has to stand flat is as far as its ankle from the hip", (): void => {
    // The ankle stands 0.125 m over the ground and 0.885 m from the hip, the two bars above it are 0.875 m.
    const [ankle, aside]: readonly [number, number] = [0.885, 0.4];
    const down: number = Math.sqrt(ankle * ankle - aside * aside);
    const solved = solve(LEG, [10, 10, -20], [
      wishFrame({ id: "stands", of: onBody("leg", "tip"), hold: { x: 0, y: 0, z: aside, turnX: 180, turnY: 0, turnZ: 0 } }),
    ], down + 0.125);
    // The sole itself is nearer to the hip than all three links are long.
    const drop = down + 0.125;
    assert.ok(Math.sqrt(drop * drop + aside * aside) < 1);
    // The turn may miss by 0.1 degrees, which lets the ankle go a fifth of a millimetre at 0.125 m, but not the proof.
    near(lackOf(solved), 0.01, 1e-9, `after ${solved.rounds} rounds`);
    assert.equal(solved.stopped, "settled", `after ${solved.rounds} rounds`);
  });

  test("a hoof that meets the ground by its surface is told, and its leg stretches toward it", (): void => {
    const open = { type: "open" } as const;
    const solved = solve(LEG, [10, 10, -10], [{
      type: "relation", id: "bears", meet: "surfaces", during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      a: onBody("ground", "top"), b: onBody("leg", "tip"), hold: { x: open, z: open, turnX: open, turnY: open, turnZ: open },
    }], 1.0835);
    const { values } = solved.pose.bodies[0]!;
    const told: string = `${values.join(" ")}, ${solved.stopped} after ${solved.rounds} rounds`;
    near(lackOf(solved), 0.0835, 1e-9, told);
    for (const value of values) near(value, 0, 0.5, told);
    assert.equal(solved.stopped, "settled", told);
    assert.ok(solved.rounds <= 4, told);
  });
});
