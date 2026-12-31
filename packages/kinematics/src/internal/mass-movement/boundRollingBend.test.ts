import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IFrameRates } from "../least-work/IFrameRates";
import { boundRollingBend } from "./boundRollingBend";

type IProps = Parameters<typeof boundRollingBend>[0];

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const [RADIUS, TURN, TIME]: readonly [number, number, number] = [0.3, 1.7, 1e-6];
/** The rates of a length that goes round evenly. */
const round = (length: number): Float64Array => Float64Array.from({ length: 5 }, (_, order) => length * TURN ** order);
const STILL: IFrameRates = { place: new Float64Array(5), turn: Float64Array.of(1, 0, 0, 0, 0) };
const TURNS: IFrameRates = { place: new Float64Array(5), turn: round(1) };

/** The round side leaned about the Z axis by some radians, at a height over the lower side. */
const leaned = (angle: number, height: number): IAutoMovieRigidTransform => ({
  position: { x: 0, y: height, z: 0 },
  rotation: AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: 0, z: angle }),
});

/** A ball without an axle that rests on a plane, but for what differs. */
const bound = (more: Partial<IProps>): number | null => boundRollingBend({
  flat: STILL, hub: STILL, round: STILL, spin: new Float64Array(5), off: 0, tilt: 0, coaxial: false,
  surface: { points: [ORIGIN], disc: null, radius: RADIUS }, lowest: ORIGIN, beneath: null, at: leaned(0, RADIUS),
  seconds: 1e-3, time: TIME, ...more,
});

/** Ask over a little less and a little more than the seconds for which a touch surely does not jump. */
function lasts(steady: number, more: Partial<IProps>): void {
  const before: number | null = bound({ ...more, seconds: 0.99 * steady });
  assert.ok(before !== null && before < Infinity);
  assert.equal(bound({ ...more, seconds: 1.01 * steady }), Infinity);
}

describe("The bound of the third rate of a slip under a round side", (): void => {
  test("it is 0 for a wheel that rolls evenly on a level way, and above 0 where the same turn has no axle", (): void => {
    const wheel: Partial<IProps> = {
      round: TURNS, surface: { points: [ORIGIN], disc: { axis: { x: 0, y: 0, z: 1 }, radius: RADIUS }, radius: 0 },
    };
    const goes: IFrameRates = { ...STILL, place: Float64Array.of(1, RADIUS * TURN, 0, 0, 0) };
    assert.equal(bound({ ...wheel, hub: goes, spin: Float64Array.of(TURN, 0, 0, 0, 0), coaxial: true }), 0);
    assert.ok(bound({ ...wheel, hub: { ...goes, turn: TURNS.turn } })! > 0);
  });

  test("a ball whose centre goes round an axis slips no more sharply than its bound", (): void => {
    // The centre has the velocity `arm turn` along a circle, and the third rate of its part along the plane is `arm turn^4`.
    const arm: number = 0.2;
    const found: number | null = bound({ hub: { place: round(arm), turn: TURNS.turn }, round: TURNS });
    assert.ok(found !== null && found < Infinity && found >= arm * TURN ** 4);
  });

  test("a ball that goes round another one slips no more sharply than its bound, until both centres can meet", (): void => {
    const apart: number = 2 * RADIUS;
    const circles: Partial<IProps> = {
      hub: { ...STILL, place: round(apart) }, beneath: ORIGIN, at: leaned(0, apart),
    };
    const found: number | null = bound(circles);
    assert.ok(found !== null && found < Infinity && found >= apart * TURN ** 4);
    lasts(1 / TURN, circles);
    // Where the centres lie on each other nothing says which way the balls touch.
    assert.equal(bound({ ...circles, at: leaned(0, 0) }), null);
  });

  test("one of two points stays the lowest until the turn can bring the other one down", (): void => {
    const [low, high]: readonly IAutoMovieVector3[] = [{ x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }];
    const bar: Partial<IProps> = { hub: TURNS, round: TURNS, surface: { points: [low!, high!], disc: null, radius: 0.1 }, lowest: low! };
    for (const angle of [0.05, 0.4]) {
      // The ends swap after `angle / turn` seconds, so this is no longer than that.
      const steady: number = Math.sin(angle) / TURN;
      assert.ok(steady < angle / TURN);
      lasts(steady, { ...bar, at: leaned(angle, 1) });
    }
    // A bar that lies level has no lowest end, unless nothing turns it.
    assert.equal(bound({ ...bar, at: leaned(0, 1) }), null);
    assert.equal(bound({ ...bar, hub: STILL, round: STILL, at: leaned(0, 1) }), 0);
  });

  test("a disc keeps its lean until the turn can lay it flat", (): void => {
    const plate: Partial<IProps> = {
      hub: TURNS, round: TURNS, surface: { points: [ORIGIN], disc: { axis: { x: 0, y: 1, z: 0 }, radius: RADIUS }, radius: 0.01 },
    };
    for (const angle of [0.05, 0.4]) {
      const found: number | null = bound({ ...plate, at: leaned(angle, RADIUS), seconds: (0.1 * angle) / TURN });
      assert.ok(found !== null && found < Infinity);
      // It lies flat after `angle / turn` seconds.
      const late: number | null = bound({ ...plate, at: leaned(angle, RADIUS), seconds: angle / TURN });
      assert.equal(late, Infinity);
    }
    assert.equal(bound({ ...plate, at: leaned(0, RADIUS) }), null);
  });
});
