import { solidDomainContains as internalSolidDomainContains } from "../internal/solid-trace/solidDomainContains";
import { solidDomainJet as internalSolidDomainJet } from "../internal/solid-trace/solidDomainJet";
import { solidSurfacePoint as internalSolidSurfacePoint } from "../internal/solid-trace/solidSurfacePoint";

/** Shared solid trace operations. */
export namespace AutoMovieGeometrySolidTraceOperations {
  export const solidDomainContains = internalSolidDomainContains;
  export const solidDomainJet = internalSolidDomainJet;
  export const solidSurfacePoint = internalSolidSurfacePoint;
}
