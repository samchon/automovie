import { admitLayerStation as internalAdmitLayerStation } from "../internal/loft/loftChainSampling/admitLayerStation";
import { locateLayerBracket as internalLocateLayerBracket } from "../internal/loft/loftChainSampling/locateLayerBracket";
import { readLoftChainCoefficients as internalReadLoftChainCoefficients } from "../internal/loft/loftChainSampling/readLoftChainCoefficients";
import { readLoftChainDerivative as internalReadLoftChainDerivative } from "../internal/loft/loftChainSampling/readLoftChainDerivative";
import { readLoftChainFrame as internalReadLoftChainFrame } from "../internal/loft/loftChainSampling/readLoftChainFrame";
import { readLoftChainLayerBracket as internalReadLoftChainLayerBracket } from "../internal/loft/loftChainSampling/readLoftChainLayerBracket";
import { readLoftChainLift as internalReadLoftChainLift } from "../internal/loft/loftChainSampling/readLoftChainLift";
import { readLoftChainSection as internalReadLoftChainSection } from "../internal/loft/loftChainSampling/readLoftChainSection";

/** Shared loft chain sampling operations. */
export namespace AutoMovieGeometryLoftChainSamplingOperations {
  export const admitLayerStation = internalAdmitLayerStation;
  export const locateLayerBracket = internalLocateLayerBracket;
  export const readLoftChainCoefficients = internalReadLoftChainCoefficients;
  export const readLoftChainDerivative = internalReadLoftChainDerivative;
  export const readLoftChainFrame = internalReadLoftChainFrame;
  export const readLoftChainLayerBracket = internalReadLoftChainLayerBracket;
  export const readLoftChainLift = internalReadLoftChainLift;
  export const readLoftChainSection = internalReadLoftChainSection;
}
