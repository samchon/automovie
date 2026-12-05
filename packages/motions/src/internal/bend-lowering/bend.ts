
import { name as bendName } from "./bend/name";
import { interrupts as bendInterrupts } from "./bend/interrupts";
import { balance as bendBalance } from "./bend/balance";
import { HOLD as BEND_HOLD } from "./bend/HOLD";
import { REACH_OUT as BEND_REACH_OUT } from "./bend/REACH_OUT";
import { plan as bendPlan } from "./bend/plan";
import { prepareLowering } from "./bend/prepareLowering";
import { choose as bendChoose } from "./bend/choose";

/**
 * Bending down to bring a hand to a low point (the floor, a low shelf, a note
 * on the ground) with the feet planted, by a stoop, a squat or a semi-squat,
 * then straightening up.
 *
 * The goal is the palm on the target, facing it from above. The body is found
 * from that goal: the strategy sets how far the hips drop, to the height the
 * body's own leg keeps at the strategy's knee flexion (a stoop's knees as
 * straight as a planted leg holds them, a semi-squat's 90 degrees, a squat's
 * 135, Washmuth, McAfee and Bickel 2022; `bendLowerHipShare`), and the trunk
 * then inclines forward just enough to bring the shoulder within the arm's
 * reach of the target (`BEND_LOWER_REACH`, where freely reaching people lean in,
 * of the arm's length plus the palm's offset), found by bisection. A stoop
 * carries its measured hip retreat from Kim and Yoo (2018). An explicitly
 * balanced bend may add a shift. The inclination is shared by the lumbopelvic
 * rhythm of forward bending: about 40 degrees of lumbar flexion against 70 of
 * hip flexion at full bending (Esola et al. 1996, Spine 21:71), so the pelvis
 * pitches 0.64 of it, the lumbar spine flexes 0.28 and the thorax 0.08
 * (`HumanTrunk.incline`). The legs are solved onto the planted feet, lowering
 * the pelvis where a leg could not reach (`resolveHumanPosture.lower`); a
 * squat, which outruns the ankles' 20 degree dorsiflexion range, lets the heels
 * rise up to 30 degrees, the feet rolling on their balls (provisional). The arm
 * goes onto the palm's goal and the gaze onto the target, and the free hand
 * braces on its own thigh just above the knee (Kingma, Faber and van Dieen
 * 2016, J Biomech 49:881, on supporting the trunk with a hand on the thigh
 * while lifting). No lifting technique is shown to be better than another (van
 * Dieen, Hoozemans and Toussaint 1999, Clin Biomech 14:685), so `auto` takes
 * the semi-squat for targets below mid-shank and the stoop above, the rule the
 * campaign sets, and squats where the semi-squat cannot reach (a short-armed
 * body cannot reach the floor from a semi-squat).
 *
 * The descent takes the time of a movement that stops on a target for the
 * hand's travel, the package's timing owner for aimed movements
 * (`motionHumanTiming.aimed`, McIntosh et al. 2018's two-factor fit,
 * the palm's target a point), scaled from 1.4 to 1.0 by the `speed` axis; the
 * hand holds for `hold` seconds and the rise takes the same time. Events:
 * `contact` and `deepest` at the bottom, `upright` at the end. A target the
 * strategy cannot reach is refused with the lowest height it reaches.
 */
export const bend = {
  name: bendName,
  interrupts: bendInterrupts,
  balance: bendBalance,
  HOLD: BEND_HOLD,
  REACH_OUT: BEND_REACH_OUT,
  plan: bendPlan,
  prepareLowering: prepareLowering,
  choose: bendChoose,
};
