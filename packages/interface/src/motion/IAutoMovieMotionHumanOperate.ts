import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanBalance } from "./IAutoMovieMotionHumanBalance";
import type { IAutoMovieMotionHumanOperateInsert } from "./IAutoMovieMotionHumanOperateInsert";
import type { IAutoMovieMotionHumanOperateMechanismButton } from "./IAutoMovieMotionHumanOperateMechanismButton";
import type { IAutoMovieMotionHumanOperateMechanismHinge } from "./IAutoMovieMotionHumanOperateMechanismHinge";
import type { IAutoMovieMotionHumanOperateMechanismKnob } from "./IAutoMovieMotionHumanOperateMechanismKnob";
import type { IAutoMovieMotionHumanOperateMechanismSlider } from "./IAutoMovieMotionHumanOperateMechanismSlider";
import type { IAutoMovieMotionManner } from "./IAutoMovieMotionManner";

/**
 * Operating an articulated thing with one hand while standing: pressing a
 * button along its axis, turning a knob about its axis, pulling or pushing a
 * drawer along its slide, or swinging a hinged door by its handle.
 *
 * The goal is the hand on the thing's moving part, and the part's motion is the
 * mechanism's own: a button's face goes in along its axis, a knob turns about
 * its axis, a slider's handle travels along its axis, a leaf's handle turns
 * about its hinge line: a door's vertical line through the point it names, or
 * the prop's own hinge axis (a cock's cross pin, `operateDrive.hinge`). The
 * hand is shaped to the part (the index fingertip on a button, a closed grip on
 * a knob, a drawer handle or a door handle) and laid on it by
 * `AutoMovieMotionHumanTarget.hand`. A part on an upright face is grasped with
 * the hand along the face's normal: a handle overhand, the palm on its top; a
 * knob with that grasp rolled about the axis, and the hand rolls with the knob
 * as it turns, the forearm's pronation and supination (Magermans et al. 2005,
 * Clin Biomech 20:591, give the ranges daily tasks use), the grip starting half
 * the turn before the forearm's neutral so the turn is centred in that range. A
 * lid's knob, its axis nearer the vertical than `UPRIGHT`, takes the palm from
 * above. Each part's place is a target, so it can be a prop's point; the part's
 * outward normal is its axis. A part beyond the standing arm is leaned into:
 * the trunk tips about the hips by the least pitch that keeps the wrist within
 * `REACH` of the arm's length and straightens as the part comes nearer (a
 * drawer pulled out); a part still out of reach at the lean's limit is refused,
 * since it is walked up to first.
 *
 * The action is one arm phrase: the hand
 * reaches the part by `ready` in the aimed movement time to its width (McIntosh
 * et al. 2018), waits a brief moment for the grip, moves the part from
 * `strokeStart` to `strokeEnd` at the mechanism's pace (`operate.PACE`,
 * provisional): a button's press in 0.25 s, a knob at 180 degrees a second, a
 * slider at 0.4 m/s and a door's handle at 0.6 m/s along its arc, so a door
 * opened through 90 degrees by a handle 0.8 m from the hinge takes about 2.1 s;
 * holds it until `relax`, and returns to where it hung. Events: the phrase's
 * `ready` (contact or grip closed), `strokeStart`, `stroke`, `strokeEnd`
 * (bottom out, travel end, swing end) and `relax` (release).
 *
 * On a prop that articulates (`IAutoMovieMotionHumanProp.articulate`), the
 * operated contact names the articulation it is or rides, the amount is that
 * articulation's travel in its own unit and sign, the hand follows the contact
 * of the prop posed at the travel the stroke has reached, and the plan drives
 * the articulation by the same function (`operateDrive`,
 * `IAutoMovieMotionHumanActionPlan.drives`), so the door stays open after the
 * hand lets go and the hand cannot drift off the handle. The `insert` mechanism
 * moves a held prop's working point along a socket's axis instead
 * (`operateInsert`).
 *
 * Not yet: the A8 affordance kinds (`hinge`, `slider`, `knob`, `button`) in the
 * interface, which the core owns, so the mechanism is stated here; the body
 * stepping round a door and walking through it; two-handed or power grips;
 * pouring from a held container about its lip.
 */
export namespace IAutoMovieMotionHumanOperate {
  /** Parameters. */
  export interface IParams {
    /**
     * A balancing shift (`IAutoMovieMotionHumanBalance`): one closed-form shift
     * of its part, scaled by its weight between its two event-named instants,
     * each field absent taking the law's recommendation. Absent, none: the
     * posture is the law's own kinematic one with no balance shift or
     * centre-of-mass reading.
     */
    balance?: IAutoMovieMotionHumanBalance;

    /** What is operated. */
    kind: IAutoMovieMotionHumanOperate.IMechanism;

    /** The hand; `right` when absent. */
    hand?: AutoMovieHumanSide;

    /** How it is performed. */
    manner?: IAutoMovieMotionManner;
  }

  /** An articulated part and how it moves. */
  export type IMechanism =
    | IAutoMovieMotionHumanOperateMechanismButton
    | IAutoMovieMotionHumanOperateMechanismKnob
    | IAutoMovieMotionHumanOperateMechanismSlider
    | IAutoMovieMotionHumanOperateMechanismHinge
    | IAutoMovieMotionHumanOperateInsert.IMechanism;
}
