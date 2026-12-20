import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointAxes } from "@automovie/interface";

import { prepareRoots } from "./prepareRoots";
import { SAMPLES } from "./SAMPLES";

const inverse = AutoMovieGeometryQuaternion.inverse;
const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const BASIS: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
const ABOUT_Z = prepareAxisAngle(BASIS.twist);

describe("prepareRoots", (): void => {
  test("recovers the swivels in [0, 360) where the immobile clinical axis reads zero from SAMPLES", (): void => {
    // Local effector rotation is ABOUT_Z(swivel - 35°): twist reads zero when swivel === 35° (and 215°)!
    const rootsOf = prepareRoots(
      {
        basis: BASIS,
        frame: undefined,
        constraint: { flexion: { min: -45, max: 45 }, abduction: { min: -25, max: 25 }, twist: null },
        restInverse: IDENTITY,
      },
      "twist",
    );
    const sampled = SAMPLES.map((swivel) => inverse(ABOUT_Z(35 - swivel)));
    const roots = rootsOf(sampled);
    assert.ok(roots.length >= 1);
    assert.ok(
      roots.some((r) => Math.abs((((r - 35 + 180) % 360) + 360) % 360 - 180) <= 1e-9),
      `expected root near 35° in ${JSON.stringify(roots)}`,
    );
  });
});
