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
