import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedPose, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { LASTING } from "../test/LASTING";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { wishFrame } from "../test/wishFrame";
import { hingeTurn } from "./hingeTurn";
import { stateProblem } from "./stateProblem";
import { yieldRates } from "./yieldRates";

test("a height row with a minute independent turn gives way even where its Gram pivot vanishes", (): void => {
  const rig = drawChain("leg", [{ length: 0.375 }, { length: 0.5 }]);
  const { freedoms } = stateProblem(askPose(stateBodies({ bodies: [{ rig, fixed: true }], statements: [] })));
  const first = { change: Float64Array.of(1000, 0), sharpness: 0 };
  const give = (slope: number) => yieldRates(
    freedoms, [[first], [{ change: Float64Array.of(1000, slope), sharpness: 400 }]],
    null, null, Float64Array.of(1, 1), Uint8Array.of(1, 1),
  );
  // With the first rate fixed the second row changes by slope alone. Its damping
  // squared is the difference between 400 and the square of that slope.
  for (const slope of [0.001, -0.001, 1]) {
    const soft = give(slope);
    assert.ok(soft && soft[0] === 0 && Math.abs(soft[1]! - Math.sqrt(400 - slope * slope)) < 1e-9);
  }
  assert.equal(give(0), null);
  assert.equal(give(30), null);
  // A flat row spanned by stronger rows up to floating-point roundoff still
  // has negligible leverage on its own and must soften instead of dividing
  // roundoff in the ranked rate program.
  const flat = yieldRates(
    freedoms, [[first], [{ change: Float64Array.of(-4e-14, 0), sharpness: 400 }]],
    null, null, Float64Array.of(1, 1), Uint8Array.of(1, 1),
  );
  assert.ok(flat && flat[0] === 0 && Math.abs(flat[1]! - 20) < 1e-9);
  // Beside a peer of its own rank the same row is met together with it, with
  // or without a stronger rank that holds another joint.
  const weak = { change: Float64Array.of(-4e-14, 0), sharpness: 400 };
  const peers = [first, weak];
  const other = { change: Float64Array.of(0, 1000), sharpness: 0 };
  for (const ranks of [[peers], [[other], peers]])
    assert.equal(yieldRates(freedoms, ranks, null, null, Float64Array.of(1, 1), Uint8Array.of(1, 1)), null);
  // Two weak peers in the same rank both soften once the first yields.
  const bothWeak = yieldRates(
    freedoms, [[weak, { change: Float64Array.of(-4e-14, 0), sharpness: 400 }]],
    null, null, Float64Array.of(1, 1), Uint8Array.of(1, 1),
  );
  assert.ok(bothWeak && Math.abs(bothWeak[0]! - 20) < 1e-9 && Math.abs(bothWeak[1]! - 20) < 1e-9);
});

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const DEGREE: number = Math.PI / 180;

/** Metres in a second. */
const SPEED: number = 0.08;

test("a planted hinge retains its bend across a wrap and meets the straight double root", () => {
  for (const side of [-1, 1]) {
    const upper = { x: 0, y: -0.375, z: 0 };
    const lower = { x: 0, y: 0.3, z: side * 0.4 };
    const axis = { x: 1, y: 0, z: 0 };
    const angle = AutoMovieGeometryMath.atan2(lower.z, -lower.y);
    const turn = (reach: number) =>
      hingeTurn(upper, lower, axis, 0.375, 0.5, reach, -Math.PI, Math.PI, 0, true);
    assert.ok(Math.abs(turn(0.875) - angle) < 1e-12);
    const folded = turn(0.625);
    assert.ok(Math.abs(folded - (angle - side * Math.PI / 2)) < 1e-12);
    // The opposite solution alone fits after a full turn. It must
    // not seed the held pose when the current branch reaches a stop.
    const least = side > 0 ? -Math.PI : 0;
    const most = side > 0 ? 0 : Math.PI;
    assert.notEqual(hingeTurn(upper, lower, axis, 0.375, 0.5, 0.625, least, most, 0), 0);
    assert.equal(hingeTurn(upper, lower, axis, 0.375, 0.5, 0.625, least, most, 0, true), 0);
  }
});
/** Metres that the place of the tip may miss. */
const TOLERANCE: number = 0.001;

/**
 * Degrees in a second of two hinges about X whose tip has to stay a metre or less over a root that
 * moves up. Links of half a metre at `-bend / 2` and `bend` reach `cos(bend / 2)` up.
 *
 * @param beside What is asked beside it: nothing, a place that no hinge reaches, or bounds of the
 *   rates that bound nothing.
 */
function follow(bend: number, beside: "nothing" | "a missed wish" | "wide bounds" = "nothing"): Float64Array {
  const stated: stateBodies.IStated = stateBodies({
    bodies: [{
      rig: drawChain("chain", [-bend / 2, bend].map((rest) => ({ length: 0.5, freedom: { rest } }))), fixed: true,
    }],
    statements: [wishFrame({
      id: "stay", of: { type: "body", body: "chain", frame: "tip" }, hold: { y: AutoMovieGeometryMath.cos(bend / 2 * DEGREE), z: 0 }, when: LASTING,
    }), ...(beside === "a missed wish" ? [wishFrame({ id: "aside", of: { type: "body", body: "chain", frame: "tip" }, hold: { x: 0.5 }, when: LASTING })] : [])],
    tolerance: { distance: TOLERANCE },
  });
  const near: IAutoMovieResolvedPose = {
    bodies: stated.pose.bodies.map((one) => ({
      ...one, velocity: { linear: { ...ZERO, y: SPEED }, angular: ZERO }, rates: new Float64Array(one.values.length),
    })),
  };
  const rates: AutoMovieKinematicsPoseSolve.IRates | null = beside === "wide bounds"
    ? { least: new Float64Array(2).fill(-1e9), most: new Float64Array(2).fill(1e9) }
    : null;
  return acceptStaged(AutoMovieKinematicsPoseSolve.solve(askPose(stated, { near, rates }))).pose.bodies[0]!.rates!;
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

  test.each(["a missed wish", "wide bounds"] as const)("%s beside it changes neither", (beside): void => {
    for (const bend of [0, 1e-4, 0.01, 1, 15, 40, 90]) {
      const [alone, both]: readonly Float64Array[] = [follow(bend), follow(bend, beside)];
      assert.ok(both!.every((rate, index) => Math.abs(rate - alone![index]!) <= 1e-6 * SPEED / TOLERANCE), `${bend} degrees: ${both!.join(" ")} in place of ${alone!.join(" ")}`);
    }
  });

  test("four legs whose body goes on over two feet stretch without spinning", (): void => {
    const [speed, distance, height]: readonly [number, number, number] = [3, 0.01, 1.58];
    const still = { ...ZERO, w: 1 };
    // Hooves 1.1 m from hips that stand 0.5 m under the root: stretched 0.2088 m behind them.
    const stretched: number = Math.sqrt(1.1 * 1.1 - (height - 0.5) * (height - 0.5));
    for (const way of [0, 0.5, 0.9, 0.99, 0.999, 1, 1.001, 1.01, 1.1].map((share) => share * stretched)) {
      const place = { position: { x: 0, y: height, z: way }, rotation: still };
      const stated: stateBodies.IStated = stateBodies({
        bodies: [{ rig: GROUND_RIG, fixed: true }, { rig: FOUR_LEGGED_RIG, place }],
        statements: [
          ...([["fore-left", 0.2, 0.8], ["hind-right", -0.2, -0.3]] as const).map(([leg, x, z]) => wishFrame({
            id: leg, of: { type: "body", body: FOUR_LEGGED_RIG.id, frame: `${leg}-hoof` }, hold: { x, y: 0, z }, rank: 10, when: LASTING,
          })),
          {
            type: "path", id: "goes", rank: 20, during: { type: "interval", from: { type: "instant", id: "start" }, to: null }, pace: { type: "even", ramp: 0 },
            course: {
              type: "route", frame: { type: "body", body: FOUR_LEGGED_RIG.id, frame: "croup" }, in: { type: "world" }, pieces: [{ kind: "straight", length: 3 }],
              attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } },
            },
          },
        ],
        tolerance: { distance },
      });
      const near: IAutoMovieResolvedPose = {
        bodies: stated.pose.bodies.map((one) => ({
          ...one, velocity: { linear: { ...ZERO, z: one.body === 1 ? speed : 0 }, angular: ZERO }, rates: new Float64Array(one.values.length),
        })),
      };
      const ways = [{ statement: stated.numbers.get("goes")!, at: place, velocity: { linear: { ...ZERO, z: speed }, angular: ZERO } }];
      const { rates } = acceptStaged(AutoMovieKinematicsPoseSolve.solve(askPose(stated, { near, ways }))).pose.bodies.find(({ body }) => body === 1)!;
      const most: number = Math.max(...rates!.map((rate) => Math.abs(rate)));
      assert.ok(most <= speed / distance * Math.sqrt(2 * distance) / DEGREE, `${way} m: ${most} degrees per second`);
    }
  });
});
