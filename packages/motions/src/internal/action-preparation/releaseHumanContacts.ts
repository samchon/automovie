import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { cutHumanContact } from "./cutHumanContact";
import { findHumanContactLimb } from "./findHumanContactLimb";
import type { IClosingSpan } from "./release-human-contacts/IClosingSpan";
import { groupClosingSpans } from "./release-human-contacts/groupClosingSpans";

/**
 * A base's contact windows, each that pins a limb giving way over the seconds
 * a track closes that limb. A grip travels with its hand and a strike is the
 * movement's own, so those stay whole.
 *
 * Each window clips against only its own limb's closing spans, grouped once
 * when any window can give way. A part that states everything that bears the
 * body (`bears`) leaves the base no support at all.
 */
export function releaseHumanContacts(
  windows: readonly IAutoMovieMotionHumanPreparedContact[],
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  motionEnd: number,
  bears: boolean = false,
): IAutoMovieMotionHumanPreparedContact[] {
  if (bears)
    return windows.filter(
      ({ kind }: IAutoMovieMotionHumanPreparedContact): boolean =>
        kind === "grip" || kind === "strike",
    );
  const limbs: readonly (AutoMovieHumanLimb | undefined)[] = windows.map(
    (
      window: IAutoMovieMotionHumanPreparedContact,
    ): AutoMovieHumanLimb | undefined =>
      window.kind === "grip" || window.kind === "strike"
        ? undefined
        : findHumanContactLimb(window.part),
  );
  if (
    limbs.every((limb: AutoMovieHumanLimb | undefined): boolean => limb === undefined)
  )
    return [...windows];
  const spansByLimb: Map<AutoMovieHumanLimb, IClosingSpan[]> =
    groupClosingSpans(tracks, motionEnd);
  return windows.flatMap(
    (
      window: IAutoMovieMotionHumanPreparedContact,
      index: number,
    ): IAutoMovieMotionHumanPreparedContact[] => {
      const limb: AutoMovieHumanLimb | undefined = limbs[index];
      const spans: readonly IClosingSpan[] | undefined =
        limb === undefined ? undefined : spansByLimb.get(limb);
      return spans === undefined ? [window] : cutHumanContact(window, spans);
    },
  );
}
