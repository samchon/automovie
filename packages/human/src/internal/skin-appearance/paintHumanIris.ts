import type { IAutoMovieHumanEyeGlobe } from "@automovie/interface";

import { resolveHumanEyeGlobe } from "../head/eye-globe/resolveHumanEyeGlobe";
import { HUMAN_EYE_PATTERN } from "./HUMAN_EYE_PATTERN";
import type { IHumanIrisPalette } from "./IHumanIrisPalette";
import { sampleHumanIris } from "./sampleHumanIris";

/**
 * Paint one globe's pupil, iris and sclera as linear RGB factors over its
 * white material, sampling the iris generator once per vertex.
 *
 * The globe looks along local +X about its centre. A front vertex lies at
 * radius `hypot(y, z)` from the gaze axis. The pupil and limbus radii are the
 * person's, scaled by this globe's measured equator over the person's. The mean vertex spacing
 * inside the limbus filters the pattern, so a coarse globe shows the iris's
 * mean colour where it cannot carry fibres. The sclera and back keep factor
 * one. The factors stay fixed in the globe's frame, so gaze rotates them
 * rigidly. Geometry and gaze are not changed.
 *
 * @param positions The globe's vertices about its centre, local frame, metres.
 * @param palette Linear albedo of one iris category.
 * @param globe Eyeball of the person. Without it the mean of adults holds.
 * @returns Three factors per vertex.
 */
export function paintHumanIris(
  positions: ArrayLike<number>,
  palette: IHumanIrisPalette,
  globe: IAutoMovieHumanEyeGlobe.IDimensions = resolveHumanEyeGlobe(),
): Float32Array {
  let equator: number = 0;
  for (let v: number = 0; v < positions.length; v += 3)
    equator =
      Math.max(equator, Math.hypot(positions[v + 1]!, positions[v + 2]!));
  if (equator <= 0)
    throw new RangeError("An iris needs a globe with a positive radius.");
  const limbus: number =
    (globe.limbusRadius *
      equator) /
      globe.radial;
  const pupil: number =
    globe.pupilRadius / globe.limbusRadius;
  let inside: number = 0;
  for (let v: number = 0; v < positions.length; v += 3)
    if (
      positions[v]! > 0 &&
      Math.hypot(positions[v + 1]!, positions[v + 2]!) < limbus
    )
      ++inside;
  // Each vertex stands for an equal share of the unit iris disc.
  const pixel: number = Math.sqrt(Math.PI / Math.max(1, inside));
  const factors: Float32Array = new Float32Array(positions.length).fill(1);
  const sample: [number, number, number, number] = [0, 0, 0, 0];
  for (let v: number = 0; v < positions.length; v += 3) {
    if (positions[v]! <= 0) continue;
    sampleHumanIris(
      positions[v + 2]! / limbus,
      positions[v + 1]! / limbus,
      pixel,
      pupil,
      palette,
      HUMAN_EYE_PATTERN,
      SEED,
      sample,
    );
    for (let k: number = 0; k < 3; ++k)
      factors[v + k] = 1 + (sample[k]! - 1) * sample[3];
  }
  return factors;
}

/** Seed of the pattern. The vertices lie wider apart than the fibres, so no person is told by it. */
const SEED: number = 1731;
