import type { IAutoMovieMotionPhraseDurations } from "@automovie/interface";

/**
 * The phrase of a tool presented in both hands.
 *
 * The support closes on the tool over a delay as long as its transport, after
 * the tool arrives. The stroke is a press, as a camera's shutter is: its key
 * stays down for `press` seconds after the stroke instant, the phrase's
 * follow, so the stroke phase lasts past the stroke. The hold after it gains
 * the support's transport again, for the support to let go before the holding
 * arm returns (`heldSupportSpan`).
 *
 * @param phrase The lengths the tool's own presentation takes, seconds.
 * @param transport The support hand's transport, seconds.
 * @param press How long the press keeps its key down, seconds.
 * @returns The phrase's lengths.
 */
export function heldSupportPhrase(
  phrase: Pick<IAutoMovieMotionPhraseDurations, "prepare" | "attack" | "hold" | "retract">,
  transport: number,
  press: number,
): IAutoMovieMotionPhraseDurations {
  return {
    ...phrase,
    delay: transport,
    follow: press,
    hold: (phrase.hold ?? 0) + transport,
  };
}
