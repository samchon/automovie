import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalSupportSpanContacts } from "../../physics/contact/AutoMovieCorePhysicalSupportSpanContacts";
import { preparePhysicalSupportSpanContactsCaptureRegionAt } from "./preparePhysicalSupportSpanContactsCaptureRegionAt";

export function preparePhysicalSupportSpanContactsCaptureRegion(
  input: AutoMovieCorePhysicalSupportSpanContacts.ICaptureRegionInput,
): (remaining: number) => AutoMovieCorePhysicalPlanarPolygon.IPoint[] {
  return preparePhysicalSupportSpanContactsCaptureRegionAt<undefined>(
    input.polygon,
    input.omega,
    input.reach,
  )(input.capture, undefined);
}
