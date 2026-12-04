import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { throwsError } from "../../../../test/src/features/internal/throwsError";

export function test_engine_kinematics_resolve_center_of_mass_margin(): void {
  const square: IAutoMovieVector3[] = [
    { x: 1, y: 0.2, z: 1 },
    { x: 0, y: 0, z: 0 },
    { x: 0.5, y: 0, z: 0.4 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 0.1, z: 1 },
  ];
  const margin = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(
    square,
  );

  assert.ok(
    nclose(margin({ x: 0.5, y: 0, z: 0.5 }), 0.5, ROUNDING) &&
    nclose(margin({ x: 0.5, y: 3, z: 0.5 }), 0.5, ROUNDING),
    "the centre at any height",
  );
  assert.ok(nclose(margin({ x: 0.5, y: 0, z: 1.25 }), -0.25, ROUNDING), "beyond the far edge");
  assert.ok(nclose(margin({ x: 1, y: 0, z: 0.3 }), 0, ROUNDING), "on an edge");
  const segment: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
  ];
  const segmentMargin = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(
    segment,
  );
  assert.ok(
    nclose(segmentMargin({ x: 0.5, y: 0, z: 0 }), 0, ROUNDING) &&
    nclose(segmentMargin({ x: 0.5, y: 0, z: 0.2 }), -0.2, ROUNDING),
    "a segment has no inside",
  );
  assert.ok(
    throwsError(() => AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin([])),
    "no support is refused",
  );
}

/** Rounding of one hull edge distance, metres. */
const ROUNDING: number = 1e-12;
