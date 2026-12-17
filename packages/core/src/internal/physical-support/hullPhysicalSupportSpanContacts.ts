import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalSupportSpanContacts } from "../../physics/contact/AutoMovieCorePhysicalSupportSpanContacts";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { toPhysicalSupportSpanContactsLocal } from "./toPhysicalSupportSpanContactsLocal";

export function hullPhysicalSupportSpanContacts(
  contacts: readonly AutoMovieCorePhysicalSupportSpanContacts.IContact[],
): AutoMovieCorePhysicalPlanarPolygon.IPoint[] {
  return planarPolygonHull(
    contacts.flatMap(
      (
        contact: AutoMovieCorePhysicalSupportSpanContacts.IContact,
      ): AutoMovieCorePhysicalPlanarPolygon.IPoint[] =>
        contact.points.map(
          (
            p: { x: number; z: number },
          ): AutoMovieCorePhysicalPlanarPolygon.IPoint =>
            toPhysicalSupportSpanContactsLocal(p),
        ),
    ),
  );
}
