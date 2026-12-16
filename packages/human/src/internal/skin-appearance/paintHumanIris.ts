import { humanEyeGlobeDimensions } from "../head/eye-globe/humanEyeGlobeDimensions";
import type { IHumanIrisPalette } from "./IHumanIrisPalette";

/**
 * Paint one globe's pupil, stroma, limbal ring and sclera as linear RGB
 * factors over its white material.
 *
 * The globe looks along local +X about its centre. A front vertex lies at
 * radius `hypot(y, z)` from the gaze axis. The pupil and limbus radii are the
 * biometric means of `humanEyeGlobeDimensions`, scaled by this globe's
 * measured equator over the mean radial semi-axis. The stroma colour moves
 * from `inner` to `outer` over the middle half of the span between them.
 * The limbal ring darkens toward the limbus. Each boundary blends over
 * `EDGE`. The sclera and back keep factor one. The factors stay fixed in the
 * globe's frame, so gaze rotates them rigidly. Geometry and gaze are not
 * changed.
 *
 * @param positions The globe's vertices about its centre, local frame, metres.
 * @param palette Stroma and ring factors of one iris category.
 * @returns Three factors per vertex.
 */
export function paintHumanIris(
  positions: ArrayLike<number>,
  palette: IHumanIrisPalette,
): Float32Array {
  let equator: number = 0;
  for (let v: number = 0; v < positions.length; v += 3)
    equator = Math.max(equator, Math.hypot(positions[v + 1]!, positions[v + 2]!));
  if (!(equator > 0)) throw new RangeError("An iris needs a globe with a positive radius.");
  const scale: number = equator / humanEyeGlobeDimensions.radial;
  const pupil: number = humanEyeGlobeDimensions.pupilRadius * scale;
  const limbus: number = humanEyeGlobeDimensions.limbusRadius * scale;
  const ring: number = RING * scale;
  const edge: number = EDGE * scale;
  const factors: Float32Array = new Float32Array(positions.length);
  for (let v: number = 0; v < positions.length; v += 3) {
    const rho: number = Math.hypot(positions[v + 1]!, positions[v + 2]!);
    const front: boolean = positions[v]! > 0;
    const inIris: number = front ? 1 - smoothstep(limbus - edge, limbus + edge, rho) : 0;
    const inPupil: number = front ? 1 - smoothstep(pupil - edge, pupil + edge, rho) : 0;
    const dark: number = smoothstep(limbus - ring, limbus, rho);
    const outward: number = smoothstep(0.25, 0.75, (rho - pupil) / (limbus - pupil));
    for (let k: number = 0; k < 3; ++k) {
      const stroma: number = palette.inner[k]! + (palette.outer[k]! - palette.inner[k]!) * outward;
      factors[v + k] =
        PUPIL[k]! * inPupil +
        (stroma * (1 - dark) + palette.limbus[k]! * dark) * (inIris - inPupil) +
        (1 - inIris);
    }
  }
  return factors;
}

/** Hermite smoothstep from `a` to `b`. */
function smoothstep(a: number, b: number, x: number): number {
  const t: number = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** ESTIMATE: width of the darkened limbal ring inside the limbus, mm. */
const RING: number = 0.6;

/** Own: half-width of each colour boundary, mm. */
const EDGE: number = 0.15;

/** Own: near-black pupil factor. */
const PUPIL: readonly [number, number, number] = [0.02, 0.015, 0.015];
