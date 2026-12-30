import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { FRICTION_EDGES } from "./FRICTION_EDGES";
import type { IBearingQuestion } from "./IBearingQuestion";
import { findBoundedFeasiblePlace } from "./findBoundedFeasiblePlace";

/**
 * Check an empty inner pyramid against an outer one on the unboxed plane.
 *
 * The inner facets have apothem mu cos(pi / n). Scaling mu by its reciprocal
 * cosine makes each facet tangent to the round section. Keep slide equalities,
 * shared pull budgets, prescribed forces and axle bounds unchanged.
 */
export function excludesRoundSupport(
  question: IBearingQuestion,
  about: Vector,
  length: number,
): boolean {
  const { contacts, force } = question;
  const only = contacts.length === 1 ? contacts[0] : undefined;
  if (only?.normal && only.most !== null) {
    // With one contact the whole resultant crosses the same normal cap.
    const pressed: number = V.dot(force, only.normal);
    if (pressed - only.most > 8 * Number.EPSILON * V.length(force)) return true;
  }
  let changed: AutoMovieKinematicsMassSupport.IContact[] | undefined;
  for (const [index, contact] of contacts.entries()) {
    const { friction, normal, slides, pull } = contact;
    if (!normal || slides || pull === Infinity || !friction || friction === Infinity) continue;
    changed ??= contacts.slice();
    changed[index] = { ...contact, friction: friction * OUTER };
  }
  if (!changed) return true;
  return findBoundedFeasiblePlace({ ...question, contacts: changed }, about, length).type === "empty";
}

/** Include rounding of the cosine, division and two products in the facet coefficient. */
const OUTER: number = (1 + 8 * Number.EPSILON) / AutoMovieGeometryMath.cos(Math.PI / FRICTION_EDGES);
