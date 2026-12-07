import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysicalSupportSpanContacts } from "../../physics/AutoMovieEnginePhysicalSupportSpanContacts";
import { preparePhysicalSupportSpanContactsCaptureRegionAt } from "./preparePhysicalSupportSpanContactsCaptureRegionAt";

export function preparePhysicalSupportSpanContactsCaptureRegion(
  input: AutoMovieEnginePhysicalSupportSpanContacts.ICaptureRegionInput,
): (remaining: number) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
  return preparePhysicalSupportSpanContactsCaptureRegionAt<undefined>(
    input.polygon,
    input.omega,
    input.reach,
  )(input.capture, undefined);
}
