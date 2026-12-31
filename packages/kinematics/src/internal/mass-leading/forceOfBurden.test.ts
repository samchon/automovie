import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { forceOfBurden } from "./forceOfBurden";

/** A thing of 10 kg that is carried evenly, metres per second, in a fall of 10 metres per second squared. */
const [MASS, SPEED, FALL]: readonly [number, number, number] = [10, 0.3, 10];
const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

test("a filling burden bears its current weight on both sides of a bend", () => {
  for (const seconds of [[0, 1], [0, 0.5, 1]]) {
    const answer = forceOfBurden({
      relation: 0, seconds, gravity: { ...NONE, y: -9.80665 }, fall: 9.80665, tolerance: 0.001,
      tell: ({ reason }) => assert.fail(reason),
      read: (t) => ({ success: true, value: { mass: 1 + t, centre: NONE, velocity: NONE, turning: NONE } }),
    });
    assert.ok(answer.success);
    for (const t of [0, 0.25, 0.5, 1])
      for (const side of ["left", "right"] as const)
        assert.ok(Math.abs(readFrameCurves(answer.value.force, null, t, side).at.position.y + 9.80665 * (1 + t)) < 1e-10);
  }
});

test("opposite revolutions can agree in place and speed at every quarter", () => {
  const omega = 80 * Math.PI;
  const radius = 0.0003;
  const answer = forceOfBurden({
    relation: 0, seconds: [0, 0.1], gravity: { ...NONE, y: -9.81 }, fall: 9.81, tolerance: 0.001,
    tell: ({ reason }) => assert.fail(reason),
    read: (t) => ({ success: true, value: {
      mass: 1, centre: { ...NONE, x: radius * AutoMovieGeometryMath.cos(omega * t) },
      velocity: { ...NONE, x: -radius * omega * AutoMovieGeometryMath.sin(omega * t) }, turning: NONE,
    } }),
  });
  assert.ok(answer.success);
  for (let i = 0; i <= 128; ++i) {
    const t = 0.1 * i / 128;
    const actual = readFrameCurves(answer.value.force, null, t, i === 128 ? "left" : "right").at.position.x;
    assert.ok(Math.abs(actual - radius * omega * omega * AutoMovieGeometryMath.cos(omega * t)) <= 0.00981);
  }
});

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

test("a sub-millimetre orbit still loads the bearer through both derivatives", (): void => {
  const radius = 0.0003;
  for (const duration of [0.1, 0.2]) {
    const omega = 8 * Math.PI / duration;
    const spin = 12 * Math.PI / duration;
    for (const count of [1, 7, 13]) {
      const load = forceOfBurden({
        relation: 0, seconds: Array.from({ length: count + 1 }, (_, i) => duration * i / count),
        gravity: { x: 0, y: -9.81, z: 0 }, fall: 9.81, tolerance: 0.001,
        tell: ({ reason }) => assert.fail(reason),
        read: (second) => {
          const x = radius * AutoMovieGeometryMath.cos(omega * second);
          const y = radius * AutoMovieGeometryMath.sin(omega * second);
          return {
            success: true,
            value: {
              mass: 1, centre: { x, y: 1 + y, z: 0 },
              velocity: { x: -omega * y, y: omega * x, z: 0 },
              turning: { x: 0.02 * AutoMovieGeometryMath.cos(spin * second), y: 0.02 * AutoMovieGeometryMath.sin(spin * second), z: 1 },
            },
          };
        },
      });
      assert.ok(load.success);
      assert.ok(load.value.moment);
      for (let i = 0; i <= 128; ++i) {
        const second = duration * i / 128;
        const side = i === 128 ? "left" : "right";
        const force = readFrameCurves(load.value.force, null, second, side).at.position;
        const moment = readFrameCurves(load.value.moment, null, second, side).at.position;
        const radial = radius * omega * omega;
        assert.ok(Math.abs(force.x - radial * AutoMovieGeometryMath.cos(omega * second)) <= 0.00981);
        assert.ok(Math.abs(force.y + 9.81 - radial * AutoMovieGeometryMath.sin(omega * second)) <= 0.00981);
        assert.ok(Math.abs(moment.x - 0.02 * spin * AutoMovieGeometryMath.sin(spin * second)) <= 0.00981);
        assert.ok(Math.abs(moment.y + 0.02 * spin * AutoMovieGeometryMath.cos(spin * second)) <= 0.00981);
      }
    }
  }
});
