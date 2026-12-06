import type { AutoMovieVector3Tuple, IAutoMovieConstructionSplitBand, IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { correspondenceConstructionPortCurve } from "./correspondenceConstructionPortCurve";

describe("correspondenceConstructionPortCurve", () => {
  const surface: IAutoMovieSolidSurface = {
    name: "cylinder",
    orientation: 1,
    jet: (u: number, v: number): IAutoMovieSolidSurface.IJet => ({
      p: [Math.cos(v), Math.sin(v), u],
      u: [0, 0, 1],
      v: [-Math.sin(v), Math.cos(v), 0],
      uu: [0, 0, 0],
      uv: [0, 0, 0],
      vv: [-Math.cos(v), -Math.sin(v), 0],
    }),
  };
  const child: IAutoMovieConstructionSplitBand.ISide = { surface, station: 0, into: 1 };
  // A loop of radius 2 about the rail whose first chord is short.
  const angles: number[] = [0, 0.5, Math.PI, 1.5 * Math.PI];
  const loop: AutoMovieVector3Tuple[] = angles.map((a) => [2 * Math.cos(a), 2 * Math.sin(a), 0]);

  test("reads each phase by angle round the rail for an angle parameter", () => {
    const read = correspondenceConstructionPortCurve(child, loop, "angle");
    assert.ok(read.success);
    read.value.forEach((phase, k) => assert.ok(Math.abs(phase - angles[k]!) < 1e-9, `${k}: ${phase}`));
  });

  test("reads each phase by share of length for a length parameter", () => {
    const read = correspondenceConstructionPortCurve(child, loop, "length");
    assert.ok(read.success);
    // The short first chord holds 2 sin(1/4) of the loop's 2 sin(1/4) + 2 sin(π/2 - 1/4) + 2√2 length.
    const total: number = Math.sin(0.25) + Math.sin(Math.PI / 2 - 0.25) + Math.SQRT2;
    assert.ok(Math.abs(read.value[1]! - read.value[0]! - (2 * Math.PI * Math.sin(0.25)) / total) < 1e-2, `${read.value}`);
  });
});
