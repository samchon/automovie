import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionNative,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { solidSurfacePoint } from "../../solid-trace/solidSurfacePoint";
import { present } from "../engineLoftSection/present";
import { admitLayerStation } from "../loftChainSampling/admitLayerStation";
import { refuseLoftPhase } from "../refuseLoftPhase";
import { lazy } from "./lazy";
import { whole } from "./whole";

/**
 * Prepare a reader of a loft chain's world points at one station.
 *
 * A coefficient-only spline chain reads its controls lazily.
 */
export function sampler(
  chain: IAutoMovieLoftChain,
  s: number,
  phaseWeights?: Map<number, number[]>,
): IAutoMovieResult<IAutoMovieLoftSectionNative.Reader<AutoMovieVector3Tuple>, IAutoMovieGeometryError, null> {
  const solid: IAutoMovieLoftChain["solid"] = chain.solid;
  if (solid !== undefined) {
    const admitted: ReturnType<typeof admitLayerStation> = admitLayerStation(
      chain,
      s,
    );
    if (!admitted.success) return admitted;
    const surface: IAutoMovieSolidSurface = solid.surface;
    return {
      success: true,
      value(
        t: number,
      ): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
        if (!Number.isFinite(t)) return refuseLoftPhase(t);
        // A borrowed solid point can be overwritten by the next phase.
        // Keep the same per-sample ownership as native loft readers.
        const sample: ReturnType<typeof solidSurfacePoint> = solidSurfacePoint(surface, s, t);
        return sample.success ? { ...sample, value: [...sample.value] } : sample;
      },
    };
  }
  if (chain.basis !== "spline" || present(chain))
    return whole(chain, s, phaseWeights);
  return lazy(chain, s, phaseWeights);
}
