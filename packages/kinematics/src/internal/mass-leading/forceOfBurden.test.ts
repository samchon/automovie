import type { AutoMovieCompilerSide, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { forceOfBurden } from "./forceOfBurden";

/** A thing of 10 kg that is carried evenly, metres per second, in a fall of 10 metres per second squared. */
const [MASS, SPEED, FALL]: readonly [number, number, number] = [10, 0.3, 10];
const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

describe("The force of a thing that is carried on what bears it", (): void => {
  test("two solves of one second that disagree on its speed add no force", (): void => {
    const [first, second] = [0.4, 0.4 + 5e-14];
    const { forceAt } = carry(first, second, 0.0001);
    for (const [time, side] of [[0.2, "right"], [first, "left"], [first, "right"], [second, "left"], [second, "right"], [0.7, "right"]] as const) {
      const { x, y, z } = forceAt(time, side);
      assert.ok(Math.abs(x) <= 1e-3 && Math.abs(y + MASS * FALL) <= 1e-9 && z === 0, `${JSON.stringify({ x, y, z })} N at ${time} s from the ${side}`);
    }
  });

  test("a blow at one second changes its speed at once", (): void => {
    const [first, second] = [0.4, 0.4 + 5e-14];
    const { speedAt } = carry(first, second, 0.2);
    assert.ok(Math.abs(speedAt(first, "left") - SPEED) <= 1e-9);
    assert.ok(Math.abs(speedAt(second, "right") - (SPEED + 0.2)) <= 1e-9);
  });

  test("a thing that gets faster over a tenth of a second is pushed for it", (): void => {
    const { x, y } = carry(0.4, 0.5, 0.2).forceAt(0.45, "right");
    // 0.2 m/s more in 0.1 s take 20 N, and the thing gives them back.
    assert.ok(Math.abs(x + 20) <= 1e-6 && Math.abs(y + MASS * FALL) <= 1e-9, `${x} N`);
  });
});

/** Read the force and the speed of a thing whose speed along X grows evenly by a part between two seconds. */
function carry(first: number, second: number, more: number): ICarried {
  const force = forceOfBurden({
    relation: 0, seconds: [0, first, second, 1], gravity: { x: 0, y: -FALL, z: 0 }, fall: FALL, tolerance: 0.001, shortest: 0.001,
    tell: ({ reason }) => assert.fail(reason),
    read: (time) => {
      const during: number = Math.min(second - first, Math.max(0, time - first));
      const gained: number = (more * during) / (second - first);
      return {
        success: true,
        value: {
          mass: MASS, turning: NONE,
          centre: { x: SPEED * time + (gained * during) / 2 + more * Math.max(0, time - second), y: 1, z: 0 },
          velocity: { x: SPEED + gained, y: 0, z: 0 },
        },
      };
    },
  });
  assert.ok(force.success);
  return {
    forceAt: (time, side) => readFrameCurves(force.value.force, null, time, side).at.position,
    speedAt: (time, side) => readFrameCurves(force.value.at!, null, time, side).velocity.linear.x,
  };
}

/** A thing on its way, by the second and the side from which it is seen. */
interface ICarried {
  readonly forceAt: (time: number, side: AutoMovieCompilerSide) => IAutoMovieVector3;

  /** Along X. */
  readonly speedAt: (time: number, side: AutoMovieCompilerSide) => number;
}
