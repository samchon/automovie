import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieSolidSurface } from "../../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryLoftChainSamplingOperations from "../../../operations/AutoMovieGeometryLoftChainSamplingOperations";
import * as AutoMovieGeometrySolidTraceOperations from "../../../operations/AutoMovieGeometrySolidTraceOperations";
import { present } from "../engineLoftSection/present";
import { lazy } from "./lazy";
import { whole } from "./whole";

const solidSurfacePoint = AutoMovieGeometrySolidTraceOperations.solidSurfacePoint;
const admitLayerStation = AutoMovieGeometryLoftChainSamplingOperations.admitLayerStation;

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
