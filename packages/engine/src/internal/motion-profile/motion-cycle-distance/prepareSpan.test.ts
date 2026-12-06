import type { IAutoMovieMotionCycle, IAutoMovieSpeedProfile } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAffine } from "./IAffine";
import { preparePiece } from "./preparePiece";
import { prepareSpan } from "./prepareSpan";

const strides: IAutoMovieMotionCycle.IStride[] = [
  { speed: 1, length: 1 },
  { speed: 2, length: 1.5 },
  { speed: 4, length: 1.5 },
];
const piece: (speed: number) => IAffine = preparePiece(strides);
const length = (speed: number): number => piece(speed).base + piece(speed).slope * speed;

function phase(speed: number, acceleration: number, anchor: "start" | "end", end: number = 2): IAutoMovieSpeedProfile.IPhase {
  return { start: 0, end, from: 0, to: 0, speed, acceleration, anchor, stretch: 0 };
}

// Turns from 1 to 2 m/s on L = (1 + v) / 2 at 1 m/s^2: 2 [v - ln(1 + v)] = 2 (1 - ln(3/2)).
const lower: number = 2 * (1 - Math.log(1.5));
// Turns from 2 to 3 m/s on L = 1.5: (9 - 4) / (2 * 1.5).
const upper: number = 5 / 3;

describe("prepareSpan", () => {
  test("turns v t / L(v) at constant speed", () => {
    const turns = prepareSpan(strides, phase(3, 0, "start"), piece, length);
    assert.equal(turns(1.5), 3);
    assert.equal(turns(0), 0);
  });

  test("splits an accelerating phase at a crossed row and sums the pieces' closed forms", () => {
    const turns = prepareSpan(strides, phase(1, 1, "start"), piece, length);
    assert.ok(Math.abs(turns(1) - lower) < 1e-15);
    assert.ok(Math.abs(turns(2) - (lower + upper)) < 1e-15);
    assert.ok(Math.abs(turns(1.5) - (lower + (2.5 * 2.5 - 4) / 3)) < 1e-15);
  });

  test("reads a braking phase's speed at its end and covers the same turns as the mirrored rise", () => {
    const turns = prepareSpan(strides, phase(1, -1, "end"), piece, length);
    assert.ok(Math.abs(turns(1) - upper) < 1e-15);
    assert.ok(Math.abs(turns(2) - (lower + upper)) < 1e-15);
  });

  test("turns nothing over an empty phase or at a standstill", () => {
    assert.equal(prepareSpan(strides, phase(3, 1, "start", 0), piece, length)(1), 0);
    assert.equal(prepareSpan(strides, phase(0, 0, "start"), piece, length)(1), 0);
  });

  test("stops counting where braking reaches rest before the phase ends", () => {
    // From 1 m/s at -1 m/s^2 over 2 s: rest after 1 s, turns (0 - 1) / (2 (-1) 1).
    const turns = prepareSpan(strides, phase(1, -1, "start"), piece, length);
    assert.ok(Math.abs(turns(1.5) - 0.5) < 1e-15);
    assert.ok(Math.abs(turns(2) - 0.5) < 1e-15);
  });
});
