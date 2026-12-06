import type { IAutoMovieQuaternion, IAutoMovieSolveAirborneTakeoff } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { airborneTakeoffPrepareAngles } from "./airborneTakeoffPrepareAngles";

const turn = (axis: "x" | "y" | "z", angle: number): IAutoMovieQuaternion => ({
  x: 0,
  y: 0,
  z: 0,
  [axis]: Math.sin(angle / 2),
  w: Math.cos(angle / 2),
});
const product = (a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): IAutoMovieQuaternion => ({
  w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
  y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
  z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
});
const near = (actual: IAutoMovieSolveAirborneTakeoff.IAngles, expected: IAutoMovieSolveAirborneTakeoff.IAngles): void => {
  assert.ok(Math.abs(actual.somersault - expected.somersault) < 1e-12, `somersault ${actual.somersault}`);
  assert.ok(Math.abs(actual.tilt - expected.tilt) < 1e-12, `tilt ${actual.tilt}`);
  assert.ok(Math.abs(actual.twist - expected.twist) < 1e-12, `twist ${actual.twist}`);
};

describe("airborneTakeoffPrepareAngles", (): void => {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

  test("reads a turn about the lateral axis as somersault", (): void => {
    near(airborneTakeoffPrepareAngles(identity)(turn("x", 0.4)), { somersault: 0.4, tilt: 0, twist: 0 });
  });

  test("reads a turn about the long axis as twist", (): void => {
    near(airborneTakeoffPrepareAngles(identity)(turn("y", -0.7)), { somersault: 0, tilt: 0, twist: -0.7 });
  });

  test("measures the body relative to the reference frame", (): void => {
    const frame: IAutoMovieQuaternion = product(turn("z", 0.3), turn("y", 1.1));
    near(airborneTakeoffPrepareAngles(frame)(frame), { somersault: 0, tilt: 0, twist: 0 });
    const body: IAutoMovieQuaternion = product(turn("x", 0.5), turn("y", 0.2));
    near(airborneTakeoffPrepareAngles(frame)(product(frame, body)), airborneTakeoffPrepareAngles(identity)(body));
  });
});
