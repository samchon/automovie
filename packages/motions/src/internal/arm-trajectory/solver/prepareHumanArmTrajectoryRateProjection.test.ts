import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { HUMAN_ARM_CHART_SCALE } from "../kinematics/HUMAN_ARM_CHART_SCALE";
import type { IHumanArmTrajectoryKnotRates } from "../timing/IHumanArmTrajectoryKnotRates";
import { prepareHumanArmKnotPositions } from "../timing/prepareHumanArmKnotPositions";
import { prepareHumanArmTrajectoryRateProjection } from "./prepareHumanArmTrajectoryRateProjection";
import { assertDeepClose } from "../../test/motions/assertDeepClose";

/** Exact copies and integer steps allow no rounding or change of zero sign. */
function assertCoordinates(actual: number[], expected: number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [d, value] of expected.entries()) {
    assert.ok(nclose(actual[d]!, value, 0));
    if (value === 0) assert.ok(Object.is(actual[d], value));
  }
}

function assertArms(actual: number[][][], expected: number[][][]): void {
  assert.equal(actual.length, expected.length);
  for (const [a, knots] of expected.entries()) {
    assert.equal(actual[a]!.length, knots.length);
    for (const [k, row] of knots.entries()) assertCoordinates(actual[a]![k]!, row);
  }
}

/**
 * `prepareHumanArmTrajectoryRateProjection` holds a knot's rates on a bound
 * so the trajectory between knots keeps the ranges the knots are held to. The
 * shoulder chart's two coordinates are held to its disc of `SCALE`, and a third
 * is boxed.
 *
 * Scenarios:
 *
 * 1. Three knots of one bounded coordinate, the middle on its upper bound with
 *    velocity 2 and acceleration 3: both are outward, so the knot is held
 *    still; with acceleration −3 (turning back inward) that is kept. The ends,
 *    which no solve moves, are left as given.
 * 2. At an interior position 9 on a [0, 10] box, the outgoing second control is 13
 *    before projection. Scale its derivative by 1/4 to put that control at 10.
 *    The same derivative serves the incoming interval.
 * 3. At 3/5 of the swing radius, a perpendicular second control can move 4/5 of
 *    that radius before reaching the circle.
 */
describe("prepareHumanArmTrajectoryRateProjection", () => {
  test("a stationary interval stays still between moving transports", (): void => {
    const clock: number[] = [0, 1, 2, 3];
    const positions: number[][] = [[0], [10], [10], [0]];
    const rates: IHumanArmTrajectoryKnotRates = prepareHumanArmTrajectoryRateProjection({
      times: clock, n: 4, open: false, free: [[0]], bounds: [[[-90, 90]]],
      rest: [[0]], back: [[0]],
    })([positions], {
      velocities: [[[0], [3], [-3], [0]]],
      accelerations: [[[0], [-2], [-2], [0]]],
    });
    const at: ReturnType<ReturnType<typeof prepareHumanArmKnotPositions>> = prepareHumanArmKnotPositions(clock)(
      positions, rates.velocities[0]!, rates.accelerations[0]!,
    );
    for (const t of [1, 1.25, 1.5, 1.75, 2])
      assertDeepClose(at(t).coordinates[0], 10, "the hold stays at its knot", Number.EPSILON);
  });

  test("holds knot rates on a bound so the trajectory keeps the ranges between knots", () => {
    const scale: number = HUMAN_ARM_CHART_SCALE;
    const knots: Parameters<typeof prepareHumanArmTrajectoryRateProjection>[0] = {
      n: 3,
      open: false,
      times: [0, 1, 2],
      free: [[0]],
      bounds: [[[-1, 1]]],
      rest: [[0]],
      back: [[0]],
    };
    const x: number[][][] = [[[0], [1], [0]]];
    const out: IHumanArmTrajectoryKnotRates =
      prepareHumanArmTrajectoryRateProjection(knots)(x, {
        velocities: [[[5], [2], [5]]],
        accelerations: [[[5], [3], [5]]],
      });
    const back: IHumanArmTrajectoryKnotRates =
      prepareHumanArmTrajectoryRateProjection(knots)(x, {
        velocities: [[[5], [2], [5]]],
        accelerations: [[[5], [-3], [5]]],
      });
    assertArms(out.velocities, [[[5], [0], [5]]]);
    assertArms(out.accelerations, [[[5], [0], [5]]]);
    assertArms(back.accelerations, [[[5], [-3], [5]]]);
  
    const zero: number[] = [0, 0, 0];
    const interior: Parameters<
      typeof prepareHumanArmTrajectoryRateProjection
    >[0] = {
      ...knots,
      free: [[0, 1, 2]],
      bounds: [[null, null, [0, 10]]],
      rest: [zero],
      back: [zero],
    };
    const points: number[][][] = [[zero, [(3 * scale) / 5, 0, 9], zero]];
    const raw: IHumanArmTrajectoryKnotRates = {
      velocities: [[zero, [0, (5 * scale) / 2, 10], zero]],
      accelerations: [[zero, zero, zero]],
    };
    const fit: IHumanArmTrajectoryKnotRates =
      prepareHumanArmTrajectoryRateProjection(interior)(points, raw);
    assertDeepClose(fit.velocities[0]![1], [0, 2 * scale, 2.5], "both control limits preserve the shared feasible rates");
    const owned: IHumanArmTrajectoryKnotRates = {
      velocities: [[[...zero], [0, (5 * scale) / 2, 10], [...zero]]],
      accelerations: [[[...zero], [...zero], [...zero]]],
    };
    const row: number[] = owned.velocities[0]![1]!;
    const projected: IHumanArmTrajectoryKnotRates =
      prepareHumanArmTrajectoryRateProjection(interior, "owned")(points, owned);
    assert.equal(projected.velocities[0]![1], row);
    assert.equal(projected.accelerations, owned.accelerations);
    assert.deepEqual(Object.keys(projected).sort(), Object.keys(fit).sort());
    assertArms(projected.velocities, fit.velocities);
    assertArms(projected.accelerations, fit.accelerations);
    assert.notEqual(fit.accelerations[0]![1], zero);
    assertCoordinates(raw.velocities[0]![1]!, [0, (5 * scale) / 2, 10]);
    function point(rates: IHumanArmTrajectoryKnotRates): number {
      return prepareHumanArmKnotPositions(interior.times)(
        points[0]!,
        rates.velocities[0]!,
        rates.accelerations[0]!,
      )(1.2).coordinates[2]!;
    }
    assert.ok(point(raw) > 10 && point(fit) < 10, "the between-knot curve stays within its box");
  });
});
