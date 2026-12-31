import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

import { hashHumanIris } from "./hashHumanIris";

/**
 * Smooth value noise in `[0, 1]` over cells of one unit.
 *
 * @reference [UMA](https://github.com/umasteeringgroup/UMA): the noise of its iris, ported
 */
export function noiseHumanIris(px: number, py: number, seed: number): number {
  const x: number = Math.floor(px);
  const y: number = Math.floor(py);
  const a: number = AutoMovieGeometryUnitStepOperations.smoothstep(px - x);
  const b: number = AutoMovieGeometryUnitStepOperations.smoothstep(py - y);
  return mix(
    mix(hashHumanIris(x, y, seed), hashHumanIris(x + 1, y, seed), a),
    mix(hashHumanIris(x, y + 1, seed), hashHumanIris(x + 1, y + 1, seed), a),
    b,
  );
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
