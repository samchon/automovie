/** Source: index of refraction of the skin surface (Donner and Jensen 2006). */
const INDEX: number = 1.4;
const AMPLITUDE: number = (INDEX - 1) / (INDEX + 1);

/** Surface of the skin as a dielectric: its index of refraction and its reflection at normal incidence. */
export const HUMAN_SKIN_SURFACE: Readonly<Record<"index" | "reflection", number>> = {
  index: INDEX,
  reflection: AMPLITUDE * AMPLITUDE,
};
