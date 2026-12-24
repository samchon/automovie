import { filmGlareBlurs as internalFilmGlareBlurs } from "../internal/film-pass/filmGlareBlurs";
import { filmGlareKernels as internalFilmGlareKernels } from "../internal/film-pass/filmGlareKernels";
import { filmGlareLevels as internalFilmGlareLevels } from "../internal/film-pass/filmGlareLevels";
import { planFilmMediumTarget as internalPlanFilmMediumTarget } from "../internal/film-pass/planFilmMediumTarget";
import { planFilmOcclusionTargets as internalPlanFilmOcclusionTargets } from "../internal/film-pass/planFilmOcclusionTargets";
import { planFilmPasses as internalPlanFilmPasses } from "../internal/film-pass/planFilmPasses";
import { planFilmProbeTargets as internalPlanFilmProbeTargets } from "../internal/film-pass/planFilmProbeTargets";
import { planFilmResponseTargets as internalPlanFilmResponseTargets } from "../internal/film-pass/planFilmResponseTargets";
import { planFilmSampleTargets as internalPlanFilmSampleTargets } from "../internal/film-pass/planFilmSampleTargets";

/** Shared film pass operations. */
export namespace AutoMovieGeometryFilmPassOperations {
  export const filmGlareBlurs = internalFilmGlareBlurs;
  export const filmGlareKernels = internalFilmGlareKernels;
  export const filmGlareLevels = internalFilmGlareLevels;
  export const planFilmMediumTarget = internalPlanFilmMediumTarget;
  export const planFilmOcclusionTargets = internalPlanFilmOcclusionTargets;
  export const planFilmPasses = internalPlanFilmPasses;
  export const planFilmProbeTargets = internalPlanFilmProbeTargets;
  export const planFilmResponseTargets = internalPlanFilmResponseTargets;
  export const planFilmSampleTargets = internalPlanFilmSampleTargets;
}
