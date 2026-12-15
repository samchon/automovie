import type { AutoMovieCorePhysicalSupportSpanContacts } from "../../physics/contact/AutoMovieCorePhysicalSupportSpanContacts";
import type { IPhysicalSupportSpanContactsMeanResult } from "./IPhysicalSupportSpanContactsMeanResult";

/** Read a contact's witness centroid. */
export function meanPhysicalSupportSpanContacts(
  contact: AutoMovieCorePhysicalSupportSpanContacts.IContact,
): IPhysicalSupportSpanContactsMeanResult {
  const n: number = Math.max(1, contact.points.length);
  return {
    x: contact.points.reduce((sum, p) => sum + p.x, 0) / n,
    z: contact.points.reduce((sum, p) => sum + p.z, 0) / n,
  };
}
