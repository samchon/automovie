import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalDisturbanceResponse } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceResponse";
import { hullPhysicalSupportSpanContacts } from "../physical-support/hullPhysicalSupportSpanContacts";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { preparePlanarPolygonInside } from "../planar-polygon/preparePlanarPolygonInside";
import { contactPhysicalDisturbanceForm } from "./contactPhysicalDisturbanceForm";
import { preparePhysicalDisturbanceFollowSupportFollow } from "./preparePhysicalDisturbanceFollowSupportFollow";

export function preparePhysicalDisturbanceResponseSupport(
  feet: readonly AutoMovieCorePhysicalDisturbanceForm.Foot[],
  omega: number,
): AutoMovieCorePhysicalDisturbanceResponse.IPreparedSupport {
  const contacts = feet.map(contactPhysicalDisturbanceForm);
  const polygon = hullPhysicalSupportSpanContacts(contacts);
  const inside = preparePlanarPolygonInside(polygon);
  return {
    polygon,
    inside,
    outlines: contacts,
    follow: preparePhysicalDisturbanceFollowSupportFollow(
      polygon,
      omega,
      inside,
    ),
    centers: contacts.map((contact) =>
      planarPolygonCentroid(
        contacts.length === 1
          ? polygon
          : hullPhysicalSupportSpanContacts([contact]),
      ),
    ),
  };
}
