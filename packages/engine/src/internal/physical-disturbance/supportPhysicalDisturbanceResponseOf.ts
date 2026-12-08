import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { hullPhysicalSupportSpanContacts } from "../physical-support/hullPhysicalSupportSpanContacts";
import { contactPhysicalDisturbanceForm } from "./contactPhysicalDisturbanceForm";

export function supportPhysicalDisturbanceResponseOf(
  feet: readonly AutoMovieEnginePhysicalDisturbanceForm.Foot[],
): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
  return hullPhysicalSupportSpanContacts(
    feet.map(contactPhysicalDisturbanceForm),
  );
}
