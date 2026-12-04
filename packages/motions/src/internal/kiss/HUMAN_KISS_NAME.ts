import type { AutoMovieMotionHumanActionName } from "@automovie/interface";

/**
 * A kiss while standing or seated: the lips brought to a partner's region (a
 * cheek, the forehead, the crown, the lips, the back of a hand) by a lean from
 * the hips and the spine and neck (`AutoMovieMotionHumanTrunk.head`, the mouth
 * on the region, read where the partner is), the head turned `TURN` degrees for
 * a cheek or the lips so the noses stay clear: to the right unless `side` says
 * otherwise (Guntürkün 2003 observed a two-to-one rightward bias, which
 * Sedgewick et al. 2019 did not find, so the side is a parameter). The mouth
 * goes over the free-space transport of its travel, stays `HOLD` and comes
 * back over the same transport. A region the lean, the spine and the neck
 * cannot bring the mouth to is refused by the head command.
 *
 * A shared hand kiss (`handRole`) is a meeting (`AutoMovieMotionHumanMeeting`,
 * kind `kissHand`): the presenter's hand comes to the meeting's frame, back up,
 * and the kisser's mouth to the same frame at the same second.
 *
 * Events: `contact` when the lips arrive, `part` when they leave.
 */
/**
 * The action's name.
 */
export const HUMAN_KISS_NAME: AutoMovieMotionHumanActionName = "kiss";
