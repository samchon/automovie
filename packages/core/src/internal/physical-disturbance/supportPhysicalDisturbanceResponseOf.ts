import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/AutoMovieCorePhysicalPlanarPolygon";
import { hullPhysicalSupportSpanContacts } from "../physical-support/hullPhysicalSupportSpanContacts";
import { contactPhysicalDisturbanceForm } from "./contactPhysicalDisturbanceForm";

export function supportPhysicalDisturbanceResponseOf(
  feet: readonly AutoMovieCorePhysicalDisturbanceForm.Foot[],
): AutoMovieCorePhysicalPlanarPolygon.IPoint[] {
  return hullPhysicalSupportSpanContacts(
    feet.map(contactPhysicalDisturbanceForm),
  );
}
