import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { goalOnValue } from "../test/trial/goalOnValue";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import type { ISolvedSteps } from "./ISolvedSteps";
import { searchPose } from "./searchPose";
import { stateProblem } from "./stateProblem";

const RADIAN: number = Math.PI / 180;

/** Where bars of 0.45 m end that turn by these degrees, one behind the other. */
function tipOf(turns: readonly number[]): { readonly y: number; readonly z: number } {
  let [y, z, turn]: [number, number, number] = [0, 0, 0];
  for (const one of turns) {
    turn += one * RADIAN;
    y += 0.45 * AutoMovieGeometryMath.cos(turn);
    z += 0.45 * AutoMovieGeometryMath.sin(turn);
  }
  return { y, z };
}

/** Bars that begin at their keys, and whose tip is held at a place that contradicts them. */
function ask(keys: readonly number[], hold: { readonly y: number; readonly z: number }): ReturnType<typeof askPose> {
  const stated: stateBodies.IStated = stateBodies({
    bodies: [{
      rig: drawChain("arm", keys.map(() => ({ length: 0.45 }))), fixed: true,
      values: keys.map((value, index) => ({ of: `joint-${index + 1}`, value })),
    }],
    statements: [
      wishFrame({ id: "tip", rank: 10, of: onBody("arm", "tip"), hold }),
      ...keys.map((value, index) => ({
        ...goalOnValue({ id: `key-${index}`, at: { type: "instant", id: "start" }, body: "arm", of: `joint-${index + 1}`, axis: "turn", value, spread: 0 }),
        rank: 1000,
      })),
    ],
    tolerance: { angle: 1 },
  });
  return askPose(stated, { rounds: 20 });
}

const valuesOf = ({ state }: ISolvedSteps): readonly number[] => [...state.pose.bodies[0]!.values];

describe("a held tip that contradicts the keys of its joints", (): void => {
  test("straightens a chain that is a hair too short and does not swing about its full length", (): void => {
    // The place lies 0.3 mm beyond the 0.9 m of both bars, so within the 1 mm that are allowed.
    const solved: ISolvedSteps = searchPose(stateProblem(ask([33, 0], { y: 0.72024, z: 0.54018 })));
    const [lift, bend] = valuesOf(solved);
    assert.ok(Math.abs(lift! - 36.8699) <= 0.1 && Math.abs(bend!) <= 0.1, `${lift} and ${bend}`);
    assert.ok(solved.rounds <= 8, `${solved.rounds} rounds`);
  });

  // 0.04 mm beyond full length a knee that is bent by 1.3 degrees to either side still misses less than a tenth of what is allowed.
  test.each([[0.04, 36.8699, 0], [-0.04, 36.3303, 1.0792]] as const)("ends at the one nearest pose of two bars with their tip %s mm beyond their length", (beyond, lift, bend): void => {
    const reach: number = 0.9 + beyond / 1000;
    const solved: ISolvedSteps = searchPose(stateProblem(ask([33, 0], { y: 0.8 * reach, z: 0.6 * reach })));
    const values: readonly number[] = valuesOf(solved);
    // Bars that reach their place have two poses. The keys lie nearer to the one that bends up.
    [lift, bend].forEach((value, index) => assert.ok(Math.abs(values[index]! - value) <= 0.1, `${values.join(" and ")}`));
    assert.ok(solved.stopped === "settled" && solved.rounds <= 8, `${solved.rounds} rounds, ${solved.stopped}`);
  });

  test("ends on the only pose of two bars without a further round, and begins there when it is asked again", (): void => {
    const [keys, wanted]: readonly [readonly number[], readonly number[]] = [[40, 60], [60, 40]];
    const first: ISolvedSteps = searchPose(stateProblem(ask(keys, tipOf(wanted))));
    valuesOf(first).forEach((value, index) => assert.ok(Math.abs(value - wanted[index]!) <= 1e-6, `${value} for ${wanted[index]}`));
    assert.ok(first.rounds <= 3 && first.stopped === "settled", `${first.rounds} rounds, ${first.stopped}`);

    const again: ISolvedSteps = searchPose(stateProblem({ ...ask(keys, tipOf(wanted)), former: first.state.pose }));
    valuesOf(again).forEach((value, index) => assert.ok(Math.abs(value - wanted[index]!) <= 1e-6, `${value} for ${wanted[index]}`));
    assert.equal(again.rounds, 1);
  });

  test("shares out what is missed where the tip leaves a freedom, wherever the search begins", (): void => {
    const keys: readonly number[] = [30, 40, 30];
    const asked: ReturnType<typeof ask> = ask(keys, tipOf([50, 20, 45]));
    const first: ISolvedSteps = searchPose(stateProblem(asked));
    const again: ISolvedSteps = searchPose(stateProblem({ ...asked, former: first.state.pose }));
    for (const solved of [first, again]) {
      const values: readonly number[] = valuesOf(solved);
      const { y, z } = tipOf(values);
      const place = tipOf([50, 20, 45]);
      assert.ok(AutoMovieGeometryVector3.length({ x: 0, y: y - place.y, z: z - place.z }) <= 1e-4, `the tip is at ${y} and ${z}`);
      // What is missed is least where it has no share along the one way that leaves the tip in its place. That way is square to both rows of slopes.
      const from = keys.map((_, joint) => {
        const base = tipOf(values.slice(0, joint));
        return { y: y - base.y, z: z - base.z };
      });
      const row = (part: "y" | "z", sign: number) => ({ x: sign * from[0]![part], y: sign * from[1]![part], z: sign * from[2]![part] });
      const free = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(row("z", -1), row("y", 1)));
      const [a, b, c] = values.map((value, index) => value - keys[index]!) as [number, number, number];
      const share: number = AutoMovieGeometryVector3.dot({ x: a, y: b, z: c }, free);
      assert.ok(Math.abs(share) <= 0.1, `${share} degrees of ${a}, ${b} and ${c} could still be shared`);
    }
  });
});

test("one hinge takes only the reads needed to centre an angle with no other preference", (): void => {
  for (const [value, rounds] of [
    [0, 0], [0.00009999, 0], [0.0001, 0], [0.00010001, 1], [0.05, 1], [0.1, 1], [1, 2], [1.000001, 2],
  ] as const) {
    const stated = stateBodies({
      bodies: [{ rig: drawChain("arm", [{ length: 0.45 }]), fixed: true }],
      statements: [goalOnValue({
        id: "key", at: { type: "instant", id: "start" }, body: "arm", of: "joint-1", axis: "turn", value, spread: 0,
      })],
      tolerance: { angle: 1 },
    });
    const problem = stateProblem(askPose(stated));
    let reads = 0;
    const ground = { ...problem.ground, get sweepPlan() {
      ++reads;
      return problem.ground.sweepPlan!;
    } };
    const solved = searchPose({ ...problem, ground });
    const [angle] = valuesOf(solved);
    const detail = JSON.stringify({ value, angle, reads, rounds: solved.rounds, misses: solved.state.misses });
    assert.equal(solved.stopped, "settled", detail);
    assert.equal(solved.rounds, rounds, detail);
    assert.equal(reads, rounds + 1, detail);
    assert.ok(Math.abs(angle! - (rounds === 0 ? 0 : value)) <= 1e-12, detail);
    assert.ok(solved.state.misses.every(({ most }) => most <= 1e-4), detail);
    assert.deepEqual(solved.state.findings, []);
  }
});

test("one affine projection centres a slide, but an active limit still needs its load", () => {
  for (const most of [1, 0.125]) {
    const rig = drawChain("cart", [{
      length: 0.5,
      motion: { type: "axes", axes: [{
        id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -1, most }, rest: 0,
      }] },
    }]);
    const stated = stateBodies({
      bodies: [{ rig, fixed: true }],
      tolerance: { distance: 0.25 },
      statements: [goalOnValue({
        id: "slide", at: { type: "instant", id: "start" }, body: "cart", of: "joint-1", axis: "along", value: 0.125, spread: 0,
      })],
    });
    const problem = stateProblem(askPose(stated));
    let reads = 0;
    const ground = { ...problem.ground, get sweepPlan() {
      ++reads;
      return problem.ground.sweepPlan!;
    } };
    const answer = searchPose({ ...problem, ground });
    assert.equal(answer.rounds, most === 1 ? 1 : 2);
    assert.equal(reads, answer.rounds + 1);
    assert.equal(answer.stopped, "settled");
    assert.deepEqual(valuesOf(answer), [0.125]);
    assert.ok(answer.state.misses.every(({ most }) => most === 0));
    assert.deepEqual(answer.state.findings, []);
  }
});
