import type {
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsPoseJoining } from "./AutoMovieKinematicsPoseJoining";

const evaluate = (curve: IAutoMovieStagedCurve | null | undefined, second: number): number => {
  if (!curve) return Number.NaN;
  const piece: number = Math.max(0, curve.times.subarray(0, -1).filter((time) => time <= second).length - 1);
  const u: number = second - (curve.times[piece] ?? 0);
  return [0, 1, 2, 3].reduce((sum, power) => sum + (curve.coefficients[4 * piece + power] ?? 0) * u ** power, 0);
};

describe("Curves through solved poses", (): void => {
  const BOOM: number = 1;
  /** Join the boom's value over four seconds; everything else is at rest. */
  const join = (value: (second: number) => number, more: Partial<AutoMovieKinematicsPoseJoining.IProps> = {}): AutoMovieKinematicsPoseJoining.IJoined => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(EXCAVATOR_DIGS_STAGING));
    const root: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    return acceptStaged(AutoMovieKinematicsPoseJoining.join({
      staging, interval: { start: 0, end: 4 }, knots: new Float64Array(), base: null, holders: Int32Array.of(-1, -1),
      unknowns: [{ body: 1, root: false, coordinates: Int32Array.of(BOOM) }], tolerance: { distance: 1e-3, angle: 0.01, time: 1e-3 }, halvings: 12,
      read: (second) => ({
        success: true,
        value: {
          bodies: staging.bodies.map((body, index) => ({
            body: index, root, velocity: null, rates: null,
            values: Float64Array.from(body.rig.coordinates, (one, number) => (index === 1 && number === BOOM ? value(second) : one.rest)),
          })),
        },
      }),
      ...more,
    }));
  };

  test("the error stays within the tolerance at every second", (): void => {
    const value = (second: number): number => 20 * Math.sin(3 * second);
    const { pieces, open } = join(value);
    assert.equal(open.length, 0);
    const curve = pieces[0]?.coordinates[BOOM];
    for (let step = 0; step <= 400; step += 1)
      assert.ok(Math.abs(evaluate(curve, step / 100) - value(step / 100)) < 0.02);
  });

  test("a slower motion reads fewer poses", (): void => {
    const [slow, fast] = [1, 6].map((speed) => join((second) => 20 * Math.sin(speed * second)).seconds.length);
    assert.ok((slow ?? 0) < (fast ?? 0));
  });

  test("a stated knot keeps a jump of the rate", (): void => {
    const { pieces } = join((second) => (second < 1.5 ? 10 * second : 15), { knots: Float64Array.of(1.5) });
    const curve = pieces[0]?.coordinates[BOOM];
    assert.ok(Math.abs(evaluate(curve, 1.499) - 14.99) < 1e-3);
    assert.ok(Math.abs(evaluate(curve, 1.6) - 15) < 1e-3);
  });

  test("an interval that never settles is named", (): void => {
    const { open } = join((second) => 20 * Math.sin(200 * second), { halvings: 2 });
    assert.ok(open.length > 0);
  });
});
