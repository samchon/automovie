import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { humanMotionChannels } from "../action-channels/humanMotionChannels";

/**
 * Whether a prepared motion drives a hand: it has a contact window on it or
 * drives its arm or its digits.
 */
export function humanMotionDrives(
  motion: Pick<IAutoMovieMotionHumanPreparedPart, "tracks" | "contacts">,
  side: AutoMovieHumanSide,
): boolean {
  const channels: readonly AutoMovieMotionHumanChannel[] =
    humanMotionChannels(motion);
  return (
    motion.contacts.some(
      ({ part }: IAutoMovieMotionHumanPreparedContact): boolean =>
        part === `${side}Hand`,
    ) ||
    channels.includes(`${side}Arm`) ||
    channels.includes(`${side}Hand`)
  );
}
