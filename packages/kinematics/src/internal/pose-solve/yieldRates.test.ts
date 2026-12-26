import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedPose, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { wishFrame } from "../test/wishFrame";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const DEGREE: number = Math.PI / 180;

/** Metres in a second. */
const SPEED: number = 0.08;
/** Metres that the place of the tip may miss. */
const TOLERANCE: number = 0.001;

/**
 * Degrees in a second of two hinges about X whose tip has to stay a metre or less over a root that
 * moves up. Links of half a metre at `-bend / 2` and `bend` reach `cos(bend / 2)` up.
 */
function follow(bend: number): Float64Array {
  const stated: stateBodies.IStated = stateBodies({
    bodies: [{
      rig: drawChain("chain", [-bend / 2, bend].map((rest) => ({ length: 0.5, freedom: { rest } }))), fixed: true,
    }],
    statements: [wishFrame({
      id: "stay", of: { type: "body", body: "chain", frame: "tip" }, hold: { y: AutoMovieGeometryMath.cos(bend / 2 * DEGREE), z: 0 },
    })],
    tolerance: { distance: TOLERANCE },
  });
  const near: IAutoMovieResolvedPose = {
    bodies: stated.pose.bodies.map((one) => ({
      ...one, velocity: { linear: { ...ZERO, y: SPEED }, angular: ZERO }, rates: new Float64Array(one.values.length),
    })),
  };
  return acceptStaged(AutoMovieKinematicsPoseSolve.solve(askPose(stated, { near }))).pose.bodies[0]!.rates!;
}

describe("The rates of a chain that keeps its tip while its root moves nearer", (): void => {
  test("a bent chain follows by its bend", (): void => {
    for (const bend of [15, 40, 90]) {
      const rates: Float64Array = follow(bend);
      const nearer: number = rates[1]! * DEGREE * AutoMovieGeometryMath.sin(bend / 2 * DEGREE) / 2;
      assert.ok(Math.abs(nearer - SPEED) <= 1e-9, `${bend} degrees: ${rates.join(" ")}`);
    }
  });

  test("a straight chain gives way instead of spinning", (): void => {
    // A turn `u` bends the way of a point at one metre off by `u * u / 2`, so a rate leads no farther than a tolerance of that.
    const most: number = SPEED / TOLERANCE * Math.sqrt(2 * TOLERANCE) / DEGREE;
    for (const bend of [0, 1e-9, 1e-4, 0.01, 1]) {
      const rates: Float64Array = follow(bend);
      assert.ok(rates.every((rate) => Math.abs(rate) <= most), `${bend} degrees: ${rates.join(" ")}, at most ${most}`);
    }
  });
});
