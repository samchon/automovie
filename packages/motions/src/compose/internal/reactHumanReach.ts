import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";

/*
 * A partner's reaction delay for this occurrence: the performer's seeded draw
 * of the generic reaction range (`AutoMovieMotionHumanVariation.reaction`)
 * keyed by the partner it watches, its reading recorded. Every goal that
 * tracks the same partner answers the same seen movement and so takes the
 * same delay. It moves only the pre-contact read of a live partner target;
 * every refusal is judged on the nominal goal, so none depends on it.
 */
export function reactHumanReach(
  context: IAutoMovieMotionHumanActionContext,
  partner: string,
  variations: IAutoMovieMotionHumanVariation.IUse[],
): number {
  const reaction: IAutoMovieMotionHumanVariation.IReacted =
    AutoMovieMotionHumanVariation.reaction(context, { stimulus: partner });
  variations.push(...reaction.uses);
  return reaction.seconds;
}
