
import { name as kickBallName } from "./kick-ball/name";
import { interrupts as kickBallInterrupts } from "./kick-ball/interrupts";
import { POINT as KICK_BALL_POINT } from "./kick-ball/POINT";
import { CHAMBER as KICK_BALL_CHAMBER } from "./kick-ball/CHAMBER";
import { prepareContact as kickBallPrepareContact } from "./kick-ball/prepareContact";
import { plan as kickBallPlan } from "./kick-ball/plan";

/**
 * Kicking the ball prop lying beside the support foot with the instep, from
 * standing: the kicking leg swings back, then through the ball and on.
 *
 * The goal is the foot on the ball: at `stroke` (contact) the kicking foot's
 * toes' joint, the middle of the instep, meets the back of the ball at its
 * centre's height along the kick's direction, the centre and the radius the
 * ball's own (`HumanBall`), the foot plantarflexed `POINT` degrees so the
 * instep faces the ball (Lees and Nolan 1998, J Sports Sci 16:211; Nunome et
 * al. 2002, Med Sci Sports Exerc 34:2028, compare the instep and side-foot
 * kicks). The backswing draws the foot back and up behind the ball (`CHAMBER`,
 * in shank lengths, provisional), the swing
 * (`humanLegPhraseSwing`) passes the contact at speed and runs
 * on through the follow-through along the leg's arc about the hip, at the
 * swing's own angular rate, so the leg keeps its length and the knee its bend
 * instead of locking straight on a placement past reach; with no hold, the knee
 * flexes as the foot returns to its stance. The opposite arm swings out for
 * balance. The support foot stays planted where it stood, so the ball must lie
 * within the kicking leg's reach of its hip; a farther ball is refused with the
 * reach. Phase lengths are provisional, scaled by the manner's tempo. Events:
 * the phrase's `ready` (`backswing`), `strokeStart`, `stroke` (`contact`),
 * `strokeEnd` (`followThrough`), `relax`.
 *
 * With `speed`, the foot meets the prop at the stroke's time and
 * publishes the authored outgoing velocity for that same prop. Both uses retain
 * the planted support foot.
 */
export const kickBall = {
  name: kickBallName,
  interrupts: kickBallInterrupts,
  POINT: KICK_BALL_POINT,
  CHAMBER: KICK_BALL_CHAMBER,
  prepareContact: kickBallPrepareContact,
  plan: kickBallPlan,
};
