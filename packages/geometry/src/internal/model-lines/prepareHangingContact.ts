import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled, normalize } from "../vectors/vector3";
import type { IHangingContact } from "./IHangingContact";
import type { IPreparedHangingContact } from "./IPreparedHangingContact";
import { roundDistance } from "./roundDistance";

/**
 * Prepare fixed support normal and cross-section centre once for one end of a hanging span.
 * Returns `null` when no round support can extend on this side (`!body` or `normal.y <= 0`).
 */
export function prepareHangingContact(
  contact: IHangingContact,
): IPreparedHangingContact | null {
  const { body, point } = contact;
  if (!body) return null;
  const normal: IAutoMovieVector3 = normalize(
    roundDistance(body, [point]).radial,
  );
  if (normal.y <= 0) return null;
  const center: IAutoMovieVector3 = addScaled(point, normal, -body.radius);
  return { contact, body, normal, center };
}
