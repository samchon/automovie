import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import type { IMoving } from "../frame-moving/IMoving";
import { near } from "../test/trial/near";
import { turnBy } from "../test/trial/turnBy";
import type { IFrameShift } from "./IFrameShift";
import { shiftFrame } from "./shiftFrame";

const vector = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const NONE: IFrameShift.IChanging = { value: vector(0, 0, 0), rate: vector(0, 0, 0) };

const nearVector = (actual: IAutoMovieVector3, expected: IAutoMovieVector3, tolerance: number, label: string): void => {
  for (const axis of ["x", "y", "z"] as const) near(actual[axis], expected[axis], tolerance, `${label}, ${axis}`);
};

/** Stands turned by 90° about Z, so its X points along Y of the world. */
const TURNED: IMoving = {
  at: { position: vector(1, 0, 0), rotation: turnBy("z", 90) },
  velocity: { linear: vector(0, 0, 0), angular: vector(0, 0, 0) },
};

/** A frame that goes ahead and turns, beside axes that turn otherwise, with a shift and a turn that grow. */
const at = (second: number): IMoving => {
  const own: IMoving = {
    at: { position: vector(second, 2, 0), rotation: turnBy("y", 40 * second) },
    velocity: { linear: vector(1, 0, 0), angular: vector(0, 40, 0) },
  };
  const axes: IMoving = {
    at: { position: vector(0, 0, 0), rotation: turnBy("z", 60 * second) },
    velocity: { linear: vector(0, 0, 0), angular: vector(0, 0, 60) },
  };
  return shiftFrame(own, [
    { axes, move: { value: vector(0.1 * second, 0.2, 0), rate: vector(0.1, 0, 0) }, turn: { value: vector(30 * second, 10, 0), rate: vector(30, 0, 0) } },
    { axes: own, move: { value: vector(0, 0, 0.3), rate: vector(0, 0, 0) }, turn: NONE },
  ]);
};

describe("A frame with what additions give it", (): void => {
  test("the shift lies along the named axes, and the turn is about its own origin", (): void => {
    const { at: moved } = shiftFrame(TURNED, [
      { axes: TURNED, move: { value: vector(0.02, 0, 0), rate: vector(0, 0, 0) }, turn: { value: vector(0, 0, 30), rate: vector(0, 0, 0) } },
    ]);
    nearVector(moved.position, vector(1, 0.02, 0), 1e-12, "the place");
    nearVector(AutoMovieGeometryQuaternion.rotateVector(moved.rotation, vector(1, 0, 0)), AutoMovieGeometryQuaternion.rotateVector(turnBy("z", 120), vector(1, 0, 0)), 1e-12, "its X");
  });

  test("the shares of several additions sum up in any order", (): void => {
    const share = (value: IAutoMovieVector3): IFrameShift => ({ axes: TURNED, move: { ...NONE, value }, turn: { ...NONE, value: AutoMovieGeometryVector3.scale(value, 1_000) } });
    const [one, other] = [share(vector(0.01, 0, 0)), share(vector(0, 0.02, 0.03))];
    const [first, second] = [shiftFrame(TURNED, [one, other]), shiftFrame(TURNED, [other, one])];
    nearVector(first.at.position, second.at.position, 1e-12, "the place");
    nearVector(AutoMovieGeometryQuaternion.rotateVector(first.at.rotation, vector(1, 2, 3)), AutoMovieGeometryQuaternion.rotateVector(second.at.rotation, vector(1, 2, 3)), 1e-12, "the turn");
  });

  test("the velocity is that of the place and of the turn that it has", (): void => {
    const half: number = 1e-4;
    for (const second of [0, 0.7, 2.5]) {
      const [before, now, after] = [at(second - half), at(second), at(second + half)];
      const rate = (one: IAutoMovieVector3, other: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(other, one), 1 / (2 * half));
      nearVector(now.velocity.linear, rate(before.at.position, after.at.position), 1e-5, `the speed at ${second} s`);
      const turned = AutoMovieGeometryQuaternion.multiply(after.at.rotation, AutoMovieGeometryQuaternion.inverse(before.at.rotation));
      // Over so short a time the vector part is half of the angle.
      const sign: number = Math.sign(turned.w);
      const turning = AutoMovieGeometryVector3.scale(turned, (sign * 2 * 180) / Math.PI / (2 * half));
      nearVector(now.velocity.angular, turning, 1e-3, `the turning at ${second} s`);
    }
  });
});
