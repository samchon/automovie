import { limitSubdivisionRingCross as internalLimitSubdivisionRingCross } from "../internal/subdivision-ring/limitSubdivisionRingCross";
import { limitSubdivisionRingPoint as internalLimitSubdivisionRingPoint } from "../internal/subdivision-ring/limitSubdivisionRingPoint";
import { prepareSubdivisionRingEigenbasis as internalPrepareSubdivisionRingEigenbasis } from "../internal/subdivision-ring/prepareSubdivisionRingEigenbasis";
import { prepareSubdivisionRingStep as internalPrepareSubdivisionRingStep } from "../internal/subdivision-ring/prepareSubdivisionRingStep";
import { smoothLimit as internalSmoothLimit } from "../internal/subdivision-ring/smoothLimit";
import type { SubdivisionRingEigenbasisReader as internalSubdivisionRingEigenbasisReader } from "../internal/subdivision-ring/SubdivisionRingEigenbasisReader";

/** Shared subdivision ring operations. */
export namespace AutoMovieGeometrySubdivisionRingOperations {
  export const limitSubdivisionRingCross = internalLimitSubdivisionRingCross;
  export const limitSubdivisionRingPoint = internalLimitSubdivisionRingPoint;
  export const prepareSubdivisionRingEigenbasis = internalPrepareSubdivisionRingEigenbasis;
  export const prepareSubdivisionRingStep = internalPrepareSubdivisionRingStep;
  export const smoothLimit = internalSmoothLimit;
  export type SubdivisionRingEigenbasisReader = internalSubdivisionRingEigenbasisReader;
}
