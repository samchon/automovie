import type { IAutoMovieQuaternion } from "../../../geometry/primitive/IAutoMovieQuaternion";
import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanSideRule } from "../../command/IAutoMovieMotionHumanSideRule";
import type { IAutoMovieMotionTarget } from "../../target/IAutoMovieMotionTarget";
import type { IAutoMovieMotionHumanBalance } from "../balance/IAutoMovieMotionHumanBalance";
import type { IAutoMovieMotionHumanPose } from "../posture/IAutoMovieMotionHumanPose";
import type { IAutoMovieMotionHumanFitGoals } from "../templates/interaction/IAutoMovieMotionHumanFitGoals";
import type { IAutoMovieMotionHumanSupportShape } from "./IAutoMovieMotionHumanSupportShape";

/**
 * A body support: a hand or foot taking the body's weight on a place.
 */

/** The parameter types of the Support methods. */
/**
 * Moving the body's weight across a sequence of supports: each stance's
 * contacts (`IAutoMovieMotionHumanSupport.IStance`) solved into one static key
 * posture, and the body carried from key to key with every new contact placed
 * and bearing before any contact the next stance lacks lets go.
 *
 * A key posture is the static multi-contact posture nearest the posture the
 * body enters with that puts every contact on its target, keeps the centre of
 * mass over the hull of the bearing contacts and every joint in its range
 * (Bouyarmane and Kheddar 2010; Escande, Kheddar and Miossec
 * 2013), solved from the key before it, as a planner grows its next stance from
 * its parent. Between two stances the planner solves a third key on the union
 * of both stances' contacts, so the new contacts bear before the old ones
 * release (Escande et al.'s transition configurations, in both stances at
 * once), and the body moves between keys on a minimum-jerk trajectory in joint
 * space (Flash and Hogan 1985), each joint on its own range. A part that bears in two stances in a row on different
 * targets steps: the planner first solves a key without its old contact, the
 * part over the middle of its step lifted a stepping limb's rise clear of the
 * higher end and bearing on nothing, then the transition key with
 * it set down, so a contact is broken before it is made again. The joint-space
 * trajectory currently pins one common contact; it does not yet enforce all of the
 * other held contacts between keys. A contact no key posture reaches is refused
 * with the contact, its stance and the miss.
 *
 * A bearing foot lies on the floor at its toes' joint with its toes flat; a
 * named elevated heel bears at its own socket on a stationary finite face; a
 * bearing hand lies on its palm laid flat on the surface; on the floor a knee
 * bears on its shin and the trunk on its colliders, resting on their lowest
 * points, and on a raised surface each lays its own skin flat on it (the knee,
 * the seat, the upper back or the abdomen); a contact held across stances
 * without a place stays where it was first laid; a gripping hand closes on its
 * target at its grip. Use the duration of the incoming move. A step spends
 * one third each on lifting, setting down and settling. Event indices start
 * at zero, matching the stance array. Emit `lift<i>`
 * when the move into stance `i` has its stepping parts at the top of their
 * swing, `bear<i>` when it has placed its new contacts, `stance<i>` (or the
 * stance's own event) when stance `i` is held alone.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export namespace IAutoMovieMotionHumanSupport {
  /**
   * A support preset: the stances a row of `support` fixes, so a movement over
   * one surface is data over the one planner.
   * The scramble and slide-off presets are its data, and
   * `AutoMovieMotionHumanTerrain.scramble` and `slideOff` read them.
   */
  export interface IPreset {
    /** The stances in order, as `IAutoMovieMotionHumanSupport.IParams.stances`. */
    stances: readonly IAutoMovieMotionHumanSupport.IStance[];
  }

  /**
   * The parameters a support row leaves to the composition: those of `support`
   * without the stances its preset fixes.
   */
  export type IRow = Omit<IAutoMovieMotionHumanSupport.IParams, "stances">;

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

    /** The stances, in order; the body enters the first from where it stands. */
    stances: readonly IAutoMovieMotionHumanSupport.IStance[];

    /**
     * The surface a row's `on` contacts touch: a box's top to vault, a ledge to
     * scramble onto, a table's edge to slide off; refused where a contact names
     * `on` and this is absent.
     */
    on?: IAutoMovieMotionTarget;

    /**
     * A paired support whose two matching hand contacts move through one shared
     * trajectory.
     */
    assist?: IAssist;
  }

  /**
   * Parameters stated for each side, of which the compiler plays the side its
   * rule picks as the action is entered, such as the hand a clasp is taken by.
   */
  export interface ISided<Params extends IParams = IParams> {
    /** The rule and the parameters of each side. */
    sided: {
      /** What decides the side. */
      by: IAutoMovieMotionHumanSideRule;

      /** The parameters when the left side acts. */
      left: Params;

      /** The parameters when the right side acts. */
      right: Params;
    };
  }

  /** The paired support's role in an assisted rise. */
  export type AssistRole = "helper" | "helped";

  /** Partners and the hand used to take weight during an assisted rise. */
  export interface IAssist {
    /** The role this performer takes. */
    role: AssistRole;

    /** The other role's subject id. */
    partner: string;

    /** The hand each participant contributes to the clasp. */
    hand: AutoMovieHumanSide;
  }

  /** One stance: the contacts the body rests on at once. */
  export interface IStance {
    /**
     * The contacts, at least one.
     *
     * @minItems 1
     */
    contacts: readonly IAutoMovieMotionHumanSupport.IContact[];

    /** Positive seconds to enter this stance. Refuse an unsourced duration. */
    duration?: number;

    /**
     * Seconds from the start of this move until its new contacts bear.
     * A nonstepping transfer that adds and releases supports needs this
     * instant strictly inside the move. Keep the old supports through it.
     * A step already sets down at two thirds of the move. Refuse a
     * conflicting instant or a bearing time with no new contact.
     */
    bear?: number;

    /**
     * The heading the stance faces, degrees about the vertical from the heading
     * the body enters with: half a turn after a roll from the back to the
     * front; the entry's when absent.
     */
    turn?: number;

    /**
     * The event the stance is held at, unique in the sequence; `stance<i>` when
     * absent.
     */
    event?: string;

    /**
     * The posture the stance's solve stays nearest, by its whole body's tilt
     * and its joints (degrees); the posture the body enters with when absent. A
     * stance without targets is shaped by it: kneeling, squatting, standing.
     */
    prefer?: IAutoMovieMotionHumanPose.IBodyShape;

    /**
     * What the body's shape shows in the stance, such as one straight line from
     * the feet to the shoulders. The solve meets each outcome as it meets the
     * contacts, and refuses the stance where it cannot. None when absent.
     */
    shape?: readonly IAutoMovieMotionHumanSupportShape[];

    /**
     * Included angles between displayed landmarks the stance fits, degrees, as
     * a support key's `angles` do. None when absent.
     */
    angles?: readonly IAutoMovieMotionHumanFitGoals.IAngle[];

    /**
     * Where the centre of mass lies in the stance, as a support key's `centre`
     * does; over the bearing contacts when absent.
     */
    centre?: IAutoMovieMotionHumanPose.IFitCentre;

    /**
     * The parts the stance lets go free: each lifts off the contact it bore by
     * in the stance before and hangs as the stance's posture carries it,
     * bearing on nothing, instead of holding its last place until another
     * contact of its limb replaces it; none when absent.
     */
    free?: readonly IAutoMovieMotionHumanSupport.Part[];

    /**
     * The least height of both shoulder joints, world metres, in the lift keys
     * of a step into this stance, where the stepping feet bear nothing and the
     * body hangs on its hands: a crutch walker's pushing arms keep the axillae
     * above the crutches' pads; no height when absent.
     */
    shoulders?: number;
  }

  /** One contact of a stance. */
  export interface IContact {
    /** The part. */
    part: IAutoMovieMotionHumanSupport.Part;

    /**
     * A floor point, a prop surface or a person's region. Omit to let the
     * stance solver place the contact on the floor.
     *
     * `on` selects the action's shared surface. Measure lateral placement
     * from the station in the entered heading frame. Place each hand on
     * its own side at the neutral shoulder half-width and each knee or foot
     * at the neutral hip half-width. Keep midline contacts centred.
     */
    target?: IAutoMovieMotionTarget | "on";

    /**
     * How it touches: `bear`, laid on a surface whose up it faces and pressed
     * by the body's weight; `grip`, a hand closed on a handle, holding as well
     * as pressing.
     */
    kind: "bear" | "grip";

    /**
     * Bear through the canonical heel of this foot. The target names a fixed
     * prop's finite face, whose origin is the station and whose +Y points
     * out of the material. All stances keep this contact and an unnamed
     * floor contact of the opposite foot. A heel held at entry must already
     * face the material. Absent, the ordinary contact datum applies.
     */
    socket?: "heel";

    /**
     * The world turn a hand's `grip` holds its handle with, the hand bone's
     * rotation: on a declared hand hold
     * (`IAutoMovieMotionHumanSeated.ISeat.handholds`), the turn a ride holding
     * the same affordance takes, so the hand joins the ride on the frame it
     * left with. The turn is left to the stance's solve when absent; other
     * kinds and parts ignore it.
     */
    rotation?: IAutoMovieQuaternion;

    /**
     * How far in from the edge of the action's surface a contact on it (`on`)
     * lies along the heading, as a share of the forearm and hand's length:
     * positive onto a surface ahead of the body, negative onto one behind it;
     * at the edge when absent.
     */
    inset?: number;

    /**
     * Whether the part is set down anew in this stance, stepping from where it
     * bore before to where the stance's solve lays it; a part that bears on
     * from the stance before stays where it bore when absent.
     */
    step?: boolean;

    /**
     * Positive metres above the higher endpoint at the apex of the step
     * into this contact. Required for a step without a sourced clearance.
     * Omit for a contact that stays in place.
     */
    lift?: number;
  }

  /**
   * A body part that bears: a foot on its ball and toes, a hand on its palm, a
   * knee on the shin's top, the seat on the buttocks, the back or the front of
   * the trunk lying on it.
   */
  export type Part =
    | "leftFoot"
    | "rightFoot"
    | "leftHand"
    | "rightHand"
    | "leftKnee"
    | "rightKnee"
    | "seat"
    | "back"
    | "front";
}
