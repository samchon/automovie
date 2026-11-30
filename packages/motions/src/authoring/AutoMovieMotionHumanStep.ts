import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { motionHumanShuffle } from "../compose/internal/motionHumanShuffle";
import { AutoMovieMotionHumanAuthoring } from "./AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Moves the body's support in whole steps: travelling to a root frame,
 * catching a push with capture steps, and choosing a base pose that brings a
 * set of goals within reach.
 *
 * A normal step is `step.length` of stature (0.41, Murray, Drought and Kory
 * 1964; Grieve and Gear 1966), the first and last shortened to
 * `step.firstShare`; the weight moves to the landing foot before the trailing
 * foot lifts, and the swinging sole clears the ground by `step.clearance`.
 */
export namespace AutoMovieMotionHumanStep {
  /**
   * Travel to a root frame in whole steps over a window, facing its heading
   * on arrival.
   *
   * Refuses with `base` (axis `target`) when the entry has no planted foot.
   *
   * @param context The occurrence's context.
   * @param props The phases, the target and the window.
   * @returns The part.
   */
  export function toward<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IToward<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanStep.toward", "M2", [context, props]);
  }

  /**
   * A push caught with capture steps: when the extrapolated centre of mass
   * (Hof 2005) leaves the support, steps land at the capture point (Pratt et
   * al. 2006); no step when the base absorbs the push.
   *
   * @param context The occurrence's context.
   * @param props The phases, the impulse and its instant.
   * @returns The part.
   */
  export function capture<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.ICapture<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanStep.capture", "M2", [context, props]);
  }

  /**
   * The first candidate stance that brings every goal within reach: staying,
   * or one adjustment step (Vahrenkamp et al. 2013, base pose selection).
   *
   * Refuses with `reach` (axis `goals`) when no candidate does.
   *
   * @param context The occurrence's context.
   * @param props The goals and the candidates in order.
   * @returns The chosen stance.
   */
  export function stance(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IStanceProps,
  ): IAutoMovieMotionHumanStep.IStance {
    return pendingAuthoringMember("AutoMovieMotionHumanStep.stance", "M2", [context, props]);
  }

  /**
   * One fighting-stance step that keeps the stance: the foot nearer the
   * direction of travel moves first, and the other follows without crossing
   * (IBA coaching manual pp. 36 to 39: forward, the lead foot then the rear;
   * back, the rear then the lead; sideways, the near foot then the far).
   *
   * Use it for boxing and kickboxing footwork and for a strike's step-in: a
   * half-stance step-in is a `travel` of `step.stanceShare` of the stance's
   * length, and the stepping jab's rear foot is a `drag` follow from
   * mid-delivery to mid-return. For travel to a place in walking steps use
   * {@link toward}.
   *
   * Result: each moving foot goes from where the entry stood it to the same
   * place moved by `travel`, on the phases' minimum-jerk progress over its
   * window, and holds there to the end of the act. A stepping foot is lifted
   * on a parabola peaking at `step.clearance`; a dragged foot slides on the
   * floor. The root follows the mean of the two feet's travel, so the pelvis
   * stays over the base. Each foot's plants are contact windows: before it
   * leaves and after it stands again; a foot that stays bears throughout, and
   * a dragged foot bears no plant while it slides.
   *
   * Refusals: `parameter` on a travel with no horizontal length (axis
   * `travel`), a first foot that does not land after it lifts (axis `to`), a
   * follow that does not end after it starts (axis `follow.to`), and a
   * trailing step that lifts before the first foot lands or a drag that starts
   * before the first foot lifts (axis `follow.from`).
   *
   * Variation: none of its own; the phases time the windows.
   *
   * Source: IBA coaching manual pp. 36 to 39; minimum-jerk motion (Flash and
   * Hogan 1985); toe clearance (`step.clearance`).
   *
   * @param context The occurrence's context, whose entry stands the feet.
   * @param props The phases, the travel, the first foot, its window and the
   *   follow.
   * @returns The part: the legs' and the root's primitives, the plants and the
   *   default it read.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, as above.
   */
  export function shuffle<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanStep.IShuffle<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const clearance: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "step.clearance" });
    const stepped: motionHumanShuffle.IResult = motionHumanShuffle(
      context,
      props,
      clearance.value,
    );
    return AutoMovieMotionHumanAuthoring.part({
      primitives: stepped.primitives,
      contacts: stepped.contacts,
      defaults: [clearance.use],
    });
  }
}
