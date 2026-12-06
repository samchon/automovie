import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import { hullPhysicalSupportSpanContacts } from "../physical-support/hullPhysicalSupportSpanContacts";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { preparePlanarPolygonInside } from "../planar-polygon/preparePlanarPolygonInside";
import { contactPhysicalDisturbanceForm } from "./contactPhysicalDisturbanceForm";
import { preparePhysicalDisturbanceFollowSupportFollow } from "./preparePhysicalDisturbanceFollowSupportFollow";

export function preparePhysicalDisturbanceResponseSupport(
  feet: readonly AutoMovieEnginePhysicalDisturbanceForm.Foot[],
  omega: number,
): AutoMovieEnginePhysicalDisturbanceResponse.IPreparedSupport {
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
