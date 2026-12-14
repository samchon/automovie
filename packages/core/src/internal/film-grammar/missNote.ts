import {
  IAutoMovieInteractionEvent,
  IAutoMovieReviewNote,
} from "@automovie/interface";

import { roundToThousandths } from "../scalar-arithmetic/scalarArithmetic";

/**
 * The note for a contact event that lands outside its target's body radius.
 */
export function missNote(
  beat: string,
  event: IAutoMovieInteractionEvent,
  distance: number,
  contactRadius: number,
): IAutoMovieReviewNote {
  return {
    beat,
    tier: "visual",
    issue: `the ${event.kind} at t=${roundToThousandths(event.time)}s lands ${roundToThousandths(distance)}m from "${event.target}", past the ${contactRadius}m body radius, it reads as a miss`,
    suggestion: `align the ${event.kind} with "${event.target}"'s body, retime the reaction or reposition the actor so the contact point meets it`,
  };
}
