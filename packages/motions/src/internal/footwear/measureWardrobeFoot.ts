import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import type { IWardrobeFootClock } from "./IWardrobeFootClock";
import type { IWardrobeFootPreparation } from "./IWardrobeFootPreparation";
import { prepareWardrobeFoot } from "./prepareWardrobeFoot";
import { wardrobeHands } from "../../dressing/internal/wardrobeHands";

/** Read the natural clock of an admitted exchange. */
export function measureWardrobeFoot(
  context: IAutoMovieMotionHumanActionContext<wardrobeHands.IPropParams>,
  side: AutoMovieHumanSide,
  hand: AutoMovieHumanSide,
  remove: boolean,
): IWardrobeFootClock {
  const prepared: IWardrobeFootPreparation = prepareWardrobeFoot(
    context,
    side,
    hand,
    remove,
  );
  prepared.certify();
  return prepared.clock;
}
