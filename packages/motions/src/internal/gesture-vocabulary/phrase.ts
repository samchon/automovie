import { armPhrase } from "../../everyday/internal/armPhrase";

/*
 * The upper-body acts re-expressed as rows over the arm's phrases: each row is
 * `armPhrase` with its phrase, its hand and the shape of its target fixed, so a
 * gesture, a touch, a hand at rest, a hand to the face and a wipe share one
 * plan, one timing and one set of refusals, and each accepts any base, carrier,
 * side and manner the phrase law does. The rows of the older laws (`gesture`,
 * `touch`, `rest`, `handToFace`, `wipe`) stay until these rows pass their
 * verdicts; the target a touch or a wipe needs, and the prop a tool row holds
 * (`held`), are left open.
 *
 * A row is written for the right hand: the region of a side it fixes
 * (`hipRight`) is read on the acting hand's own side (`mirror`), so the same
 * row puts the left hand on the left hip.
 *
 * Every offset is a share of the arm's length (upper arm, forearm and hand) in
 * the performer's frame, so a row fits any body; the shares are provisional,
 * set from each act's description with no measured source read.
 *
 * Duration of every row (the phrase's timing, armPhrase): the hand
 * reaches its place in the free-space time of its travel and returns in as long
 * again, `0.25 + 0.5 D` seconds for `D` metres, about 0.5 s for a 0.5 m reach
 * (motionHumanTiming.transport). A visit (a hand on the hip, a
 * phone to the ear, a hat on) holds the place for a beat, 0.4 s, unless `hold`
 * names another pause (motionHumanTiming.PAUSES). An
 * oscillation (a wave, a rub, a scratch, a stir) lasts 2 beats, 0.8 s, unless
 * `cycles` says more. `manner.pace` and the Effort `time` factor scale every
 * phase. All of these are provisional.
 */

/*
 * The phrase law itself, for a production that states its own phrase, target
 * and hand.
 */
export const phrase = armPhrase;
