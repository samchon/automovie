import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysicalSupportSpanContacts } from "../../physics/AutoMovieEnginePhysicalSupportSpanContacts";
import { hullPhysicalSupportSpanContacts } from "./hullPhysicalSupportSpanContacts";

export function remainingPhysicalSupportSpanContacts(
  contacts: readonly AutoMovieEnginePhysicalSupportSpanContacts.IContact[],
  swing: string,
): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
  return hullPhysicalSupportSpanContacts(
    contacts.filter(
      (contact: AutoMovieEnginePhysicalSupportSpanContacts.IContact): boolean => contact.bone !== swing,
    ),
  );
}
