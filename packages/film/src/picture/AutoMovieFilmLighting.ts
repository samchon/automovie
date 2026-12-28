import { applyLightOverride } from "../internal/lighting/applyLightOverride";
import { sceneFogTransmittance } from "../internal/lighting/sceneFogTransmittance";

/** Staged light edits and the quadratic transmission of scene fog. */
export namespace AutoMovieFilmLighting {
  export const override = applyLightOverride;
  export const transmittance = sceneFogTransmittance;
}
