import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanArmPlanned,
} from "@automovie/interface";

/**
 * The support hand's span on the clock of a `heldSupportPhrase`.
 *
 * The support sets out as the tool arrives, at `ready`, and has closed by
 * `strokeStart`. It grips through the stroke phase and any hold after it, and
 * lets go over the hold's last stretch, as long as its closing took, so it is
 * back by `relax`, before the holding arm returns.
 *
 * @param clock The presentation's phrase clock.
 * @returns The support's span on that clock.
 */
export function heldSupportSpan(
  clock: IAutoMovieMotionClock,
): IAutoMovieMotionHumanArmPlanned.ISpan {
  const ready: number = clock.time("ready");
  const strokeStart: number = clock.time("strokeStart");
  const relax: number = clock.time("relax");
  return {
    start: ready,
    ready: strokeStart,
    relax: relax - (strokeStart - ready),
    end: relax,
  };
}
