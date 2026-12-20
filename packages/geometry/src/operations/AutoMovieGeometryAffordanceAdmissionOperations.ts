import { affordanceFollowedTravel as internalAffordanceFollowedTravel } from "../internal/affordance-admission/affordanceFollowedTravel";
import { affordanceTravelRange as internalAffordanceTravelRange } from "../internal/affordance-admission/affordanceTravelRange";
import { ARTICULATION_KINDS as internalARTICULATION_KINDS } from "../internal/affordance-admission/ARTICULATION_KINDS";
import type { IEndpointDomain as internalIEndpointDomain } from "../internal/affordance-admission/IEndpointDomain";
import { prepareAffordanceLeadingTravel as internalPrepareAffordanceLeadingTravel } from "../internal/affordance-admission/prepareAffordanceLeadingTravel";
import { prepareInterpolateAffordanceTravel as internalPrepareInterpolateAffordanceTravel } from "../internal/affordance-admission/prepareInterpolateAffordanceTravel";
import { readFollowedTable as internalReadFollowedTable } from "../internal/affordance-admission/readFollowedTable";
import { REVERSIBLE as internalREVERSIBLE } from "../internal/affordance-admission/REVERSIBLE";

/** Shared affordance admission operations. */
export namespace AutoMovieGeometryAffordanceAdmissionOperations {
  export const affordanceFollowedTravel = internalAffordanceFollowedTravel;
  export const affordanceTravelRange = internalAffordanceTravelRange;
  export const ARTICULATION_KINDS = internalARTICULATION_KINDS;
  export type IEndpointDomain = internalIEndpointDomain;
  export const prepareAffordanceLeadingTravel = internalPrepareAffordanceLeadingTravel;
  export const prepareInterpolateAffordanceTravel = internalPrepareInterpolateAffordanceTravel;
  export const readFollowedTable = internalReadFollowedTable;
  export const REVERSIBLE = internalREVERSIBLE;
}
