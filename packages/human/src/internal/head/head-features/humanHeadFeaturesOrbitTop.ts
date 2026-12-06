import type { IAutoMovieViewPart } from "@automovie/interface";

import { humanHeadMassPartFrontAt } from "../head-mass-part/humanHeadMassPartFrontAt";
import { HUMAN_HEAD_FEATURES_ORBIT_SAMPLES } from "./HUMAN_HEAD_FEATURES_ORBIT_SAMPLES";

/**
 * The head mass's highest front over an orbital cutter's base ring and its
 * centre. The face rises toward the nasal root and the brow, so a base standing
 * off the front at the eye's centre alone left the ring's medial end inside the
 * head, and the cut's meeting curve ran into the cutter's base.
 *
 * @param mass The head mass part.
 * @param y The ring's centre height, mm.
 * @param z The ring's centre lateral place, mm.
 * @param across The ring's half extent along z, mm.
 * @param up The ring's half extent along y, mm.
 * @returns The largest forward reach, mm.
 */
export function humanHeadFeaturesOrbitTop(
  mass: IAutoMovieViewPart,
  y: number,
  z: number,
  across: number,
  up: number,
): number {
  let top: number = humanHeadMassPartFrontAt(mass, y, z);
  for (let i: number = 0; i < HUMAN_HEAD_FEATURES_ORBIT_SAMPLES; i++) {
    const phase: number = (2 * Math.PI * i) / HUMAN_HEAD_FEATURES_ORBIT_SAMPLES;
    top = Math.max(
      top,
      humanHeadMassPartFrontAt(
        mass,
        y + up * Math.sin(phase),
        z + across * Math.cos(phase),
      ),
    );
  }
  return top;
}
