import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";

/** Cosine below which a face counts as upright. It carries nothing that lies on it. */
const UPRIGHT: number = 64 * Number.EPSILON;

/**
 * Keep what contacts give to the weight of a thing that something else moves over them.
 *
 * Whoever moves it also overcomes the friction, holds it on a slope and presses it on, with a force
 * that nobody states. So a contact neither brakes the thing nor lets it slip, and none of its load is
 * stated. What is left to it is to bear the weight where its face looks up.
 */
export function bearWeight(
  contacts: readonly AutoMovieKinematicsMassSupport.IContact[],
  up: IAutoMovieVector3,
): readonly AutoMovieKinematicsMassSupport.IContact[] {
  return contacts.flatMap((
    { slides: _slides, passes: _passes, ...contact },
  ) => {
    if (contact.normal === null) return [{ ...contact, force: null }];
    const upward: number = AutoMovieGeometryVector3.dot(contact.normal, up);
    if (upward <= UPRIGHT) return [];
    // The slope itself, and as much again, so that the weight does not lie on the border of the cone.
    const slope: number = Math.sqrt(Math.max(0, 1 - upward * upward)) / upward;
    return [{ ...contact, force: null, friction: Math.max(contact.friction ?? 0, 2 * slope) }];
  });
}
