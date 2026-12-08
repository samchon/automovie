import type {
  IAutoMovieFluidState,
  IAutoMovieLowerWaterFeature,
  IAutoMovieWaterFeatureFrame,
} from "@automovie/interface";

import { sampleFluidDomain } from "../fluid-solver/sampleFluidDomain";
import { simulateFluidDomain } from "../fluid-solver/simulateFluidDomain";
import { sampleFluidSpray } from "../fluid-spray/sampleFluidSpray";
import { fluidSurfaceGeometry } from "../fluid-surface/fluidSurfaceGeometry";

/**
 * Lower one bound water feature to its state, surface and spray at a shot
 * second; a static feature reads step zero.
 */
export function lowerWaterFeature(
  props: IAutoMovieLowerWaterFeature.IProps,
): IAutoMovieWaterFeatureFrame {
  if (props.feature.domain !== props.domain.id)
    throw new Error(
      `water feature "${props.feature.id}" binds fluid domain "${props.feature.domain}", not "${props.domain.id}"`,
    );
  const state: IAutoMovieFluidState =
    props.feature.mode === "static"
      ? simulateFluidDomain(props.domain, 0)
      : sampleFluidDomain(props.domain, props.time);
  return {
    feature: props.feature.id,
    state,
    surface: fluidSurfaceGeometry({ domain: props.domain, state }),
    spray: sampleFluidSpray({
      domain: props.domain,
      state,
      cameraDistance: props.cameraDistance ?? 0,
    }),
  };
}
