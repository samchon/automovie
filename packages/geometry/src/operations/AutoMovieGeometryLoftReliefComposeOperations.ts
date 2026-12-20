import { admitPole as internalAdmitPole } from "../internal/loft/engineLoftReliefCompose/admitPole";
import { jet as internalJet } from "../internal/loft/engineLoftReliefCompose/jet";
import { phase as internalPhase } from "../internal/loft/engineLoftReliefCompose/phase";
import { point as internalPoint } from "../internal/loft/engineLoftReliefCompose/point";
import { prepareReliefPointStation as internalPrepareReliefPointStation } from "../internal/loft/engineLoftReliefCompose/prepareReliefPointStation";

/** Shared loft relief compose operations. */
export namespace AutoMovieGeometryLoftReliefComposeOperations {
  export const admitPole = internalAdmitPole;
  export const jet = internalJet;
  export const phase = internalPhase;
  export const point = internalPoint;
  export const prepareReliefPointStation = internalPrepareReliefPointStation;
}
