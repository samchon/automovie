import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { humanMotionChannels } from "../action-channels/humanMotionChannels";

/**
 * Whether a prepared motion moves the arm of a hand holding a prop: it writes
 * that arm, or puts the hand on anything but a grip carrying the prop it
 * holds. Keeping the prop in the hand and working its joint with the digits
 * leave the arm to the hold.
 */
export function humanMotionMovesHeldArm(
  motion: Pick<IAutoMovieMotionHumanPreparedPart, "tracks" | "contacts">,
  side: AutoMovieHumanSide,
  prop: string,
): boolean {
  const channels: readonly AutoMovieMotionHumanChannel[] =
    humanMotionChannels(motion);
  return (
    channels.includes(`${side}Arm`) ||
    motion.contacts.some(
      ({ part, kind, support }: IAutoMovieMotionHumanPreparedContact): boolean =>
        part === `${side}Hand` &&
        !(
          kind === "grip" &&
          support.kind === "prop" &&
          support.carries !== false &&
          support.subject === prop
        ),
    )
  );
}
