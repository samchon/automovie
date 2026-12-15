import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import { hullPhysicalSupportSpanContacts } from "../physical-support/hullPhysicalSupportSpanContacts";
import { contactPhysicalDisturbanceForm } from "./contactPhysicalDisturbanceForm";

export function supportPhysicalDisturbanceResponseOf(
  feet: readonly AutoMovieCorePhysicalDisturbanceForm.Foot[],
): AutoMovieCorePhysicalPlanarPolygon.IPoint[] {
  return hullPhysicalSupportSpanContacts(
    feet.map(contactPhysicalDisturbanceForm),
  );
}
