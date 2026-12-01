import {
  IAutoMovieInteractionEvent,
  IAutoMovieReviewNote,
} from "@automovie/interface";
import {
  roundToThousandthsMath,
} from "../../math/internal/roundToThousandthsMath";

/*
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
    issue: `the ${event.kind} at t=${roundToThousandthsMath(event.time)}s lands ${roundToThousandthsMath(distance)}m from "${event.target}", past the ${contactRadius}m body radius, it reads as a miss`,
    suggestion: `align the ${event.kind} with "${event.target}"'s body, retime the reaction or reposition the actor so the contact point meets it`,
  };
}
