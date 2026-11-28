import { AutoMovieEnginePhysicalDisturbanceForm } from "../AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../AutoMovieEnginePhysicalPlanarPolygon";
import { AutoMovieEnginePhysicalSupportSpanContacts } from "../AutoMovieEnginePhysicalSupportSpanContacts";

export function disturbanceSupport(
  feet: readonly AutoMovieEnginePhysicalDisturbanceForm.Foot[],
): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
  return AutoMovieEnginePhysicalSupportSpanContacts.hull(
    feet.map(AutoMovieEnginePhysicalDisturbanceForm.contact),
  );
}
