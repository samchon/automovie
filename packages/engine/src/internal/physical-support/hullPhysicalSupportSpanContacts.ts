import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { AutoMovieEnginePhysicalSupportSpanContacts } from "../../physics/AutoMovieEnginePhysicalSupportSpanContacts";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { toPhysicalSupportSpanContactsLocal } from "./toPhysicalSupportSpanContactsLocal";

export function hullPhysicalSupportSpanContacts(contacts: readonly AutoMovieEnginePhysicalSupportSpanContacts.IContact[]): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
  return planarPolygonHull(
    contacts.flatMap(
      (contact: AutoMovieEnginePhysicalSupportSpanContacts.IContact): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =>
        contact.points.map(
          (p: { x: number; z: number }): AutoMovieEnginePhysicalPlanarPolygon.IPoint =>
            toPhysicalSupportSpanContactsLocal(p),
        ),
    ),
  );
}
