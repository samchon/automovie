import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalSupportSpanContacts } from "../../physics/contact/AutoMovieCorePhysicalSupportSpanContacts";
import { hullPhysicalSupportSpanContacts } from "./hullPhysicalSupportSpanContacts";

export function remainingPhysicalSupportSpanContacts(
  contacts: readonly AutoMovieCorePhysicalSupportSpanContacts.IContact[],
  swing: string,
): AutoMovieCorePhysicalPlanarPolygon.IPoint[] {
  return hullPhysicalSupportSpanContacts(
    contacts.filter(
      (contact: AutoMovieCorePhysicalSupportSpanContacts.IContact): boolean => contact.bone !== swing,
    ),
  );
}
