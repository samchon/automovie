import { AutoMovieGeometryVector3 } from "@automovie/geometry";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";

/**
 * Check whether a contact's reaction force at every corner is provably constrained to a single
 * signed scalar multiple of its unit normal (`f = fn * normal`).
 *
 * Only non-sliding, finite-pull contacts with an explicit non-zero normal and zero friction
 * qualify: contacts with `pull === Infinity` skip tangential zero equalities, and sliding
 * contacts carry tangential kinetic friction along `slides.against`.
 */
export function isScalarNormalContact(
  contact: Pick<
    AutoMovieKinematicsMassSupport.IContact,
    "normal" | "friction" | "pull" | "slides"
  >,
): boolean {
  return (
    contact.normal !== null &&
    AutoMovieGeometryVector3.dot(contact.normal, contact.normal) > 0 &&
    !contact.slides &&
    contact.pull !== Infinity &&
    contact.friction === 0
  );
}
