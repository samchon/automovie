import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";

import { requireGeometryValue } from "./requireGeometryValue";
import type { IAutoMovieLoftSectionNative } from "../../../../geometry/loft/IAutoMovieLoftSectionNative";

/** Sample a station known to admit geometry in the fixture. */
export function requireLoftSample<T>(
  prepared: IAutoMovieResult<IAutoMovieLoftSectionNative.Reader<T> | null, IAutoMovieGeometryError, null>,
  phase: number,
): T {
  const sample: IAutoMovieLoftSectionNative.Reader<T> | null = requireGeometryValue(prepared);
  assert.ok(sample !== null);
  return requireGeometryValue(sample(phase));
}
