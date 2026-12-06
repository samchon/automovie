import { AutoMovieEngineCubicOval64 } from "@automovie/engine";
import type { IAutoMovieCubicOval64 } from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("AutoMovieEngineCubicOval64 finds the oval axes without overflow at extreme supported scales", (): void => {
  const extreme: IAutoMovieCubicOval64.IAxesBySimpsonResult =
    AutoMovieEngineCubicOval64.axesBySimpson(100, Number.MAX_VALUE);
  assert(extreme.depthMm > 0, "extreme depth");
  assert(Math.abs(extreme.breadthMm / 50 - 1) < 1e-3, "extreme breadth");
  const wide: IAutoMovieCubicOval64.IAxesBySimpsonResult =
    AutoMovieEngineCubicOval64.axesBySimpson(100, 4);
  const tall: IAutoMovieCubicOval64.IAxesBySimpsonResult =
    AutoMovieEngineCubicOval64.axesBySimpson(100, 0.25);
  const large: IAutoMovieCubicOval64.IAxesBySimpsonResult =
    AutoMovieEngineCubicOval64.axesBySimpson(200, 4);
  assert(nclose(wide.breadthMm, tall.depthMm, 1e-9), "reciprocal breadth");
  assert(nclose(wide.depthMm, tall.breadthMm, 1e-9), "reciprocal depth");
  assert(nclose(large.breadthMm, 2 * wide.breadthMm, 1e-9), "doubled breadth");
  assert(nclose(large.depthMm, 2 * wide.depthMm, 1e-9), "doubled depth");
  assert(
    throwsError(() =>
      AutoMovieEngineCubicOval64.axesBySimpson(Number.MIN_VALUE),
    ),
    "underflow",
  );
});
