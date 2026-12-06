import { compareAbsentFirst } from "../../total-order/compareAbsentFirst";
import { compareTotalNumber } from "../../total-order/compareTotalNumber";
import { compareTotalQuaternion } from "../../total-order/compareTotalQuaternion";
import { compareTotalVector3 } from "../../total-order/compareTotalVector3";
import type { ISite } from "../human-arm-trajectory-model/ISite";

/**
 * Two hand sites in total order: the point, the contact, the disc, then the
 * rotation, a free one first.
 * Parameter a: The first site.
 * Parameter b: The second site.
 * Returns: -1 where `a` is first, 1 where `b` is, 0 where they are the same.
 */
export function compareHumanArmSite(a: ISite, b: ISite): number {
  return (
    compareTotalVector3(a.point, b.point) ||
    compareTotalVector3(a.contact, b.contact) ||
    compareTotalNumber(a.disc, b.disc) ||
    compareAbsentFirst(a.rotation, b.rotation, compareTotalQuaternion)
  );
}
