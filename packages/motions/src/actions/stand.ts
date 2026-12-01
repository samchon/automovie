import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStand,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { stand as geometry } from "../compose/locomotion/stand";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/**
 * Quiet standing for `hold` seconds (1.5 when absent): both feet planted where
 * the entry left them (or landed beside each other from the air), the pelvis
 * settling over them in up to 0.5 s, the arms hanging relaxed and the body
 * swaying a few millimetres.
 *
 * Use it between actions that move the body, or to hold a performer still in a
 * shot. To stand while doing something with the arms or head, give that action
 * instead: it is performed on a standing base already.
 *
 * `hold` is the positive duration in seconds, defaulting to `SECONDS`. It stays
 * fixed at any skill or pace. `sway` is the RMS displacement in metres along
 * each of the performer's two horizontal axes. Omit it for 3 mm at elite skill
 * or up to 4.8 mm at novice skill, or pass zero for stillness. The seed changes
 * the sway path while keeping the entry, end and plants exact. `on.prop` names
 * the moving support. Omit it to continue the common prop under both planted
 * feet or keep the feet in their entry supports.
 *
 * Events: `settled` once the pelvis has settled over the feet.
 *
 * Cuts: any action may cut a stand at any instant.
 *
 * A `parameter` refusal on `hold` or `sway` calls for positive seconds or
 * nonnegative metres, respectively. A `base` refusal on `base` calls for a rise
 * from a seated or lying entry, or for the preceding action to land when the
 * body enters too far above the floor to settle under gravity.
 *
 * The sway follows quiet-standing measurements from Prieto et al. (1996) and
 * skill-dependent balance from Perrin et al. (2002).
 *
 * @example
 *   // Walk two metres ahead, then stand still for two seconds.
 *   AutoMovieMotionHumanChain.subject("anna")
 *     .walk({ to: { x: 0, y: 0, z: 2 } })
 *     .stand({ hold: 2 });
 */
export namespace stand {
  /** The registered action name. */
  export const name = "stand" as const;

  /** Every action can cut into the stand at any point in its duration. */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
  };

  /** Parts a simultaneous action can move while the stance holds. */
  export const yields: NonNullable<IAutoMovieMotionHumanActionLaw["yields"]> = [
    "head",
    "leftHand",
    "rightHand",
    "leftArm",
    "rightArm",
    "trunkTurn",
  ];

  /**
   * Plans the stand from the body's current supports and quiet posture.
   *
   * @param context The body's action context, including stand parameters.
   * @param side The side that signs lateral sway, `right` by default. Using
   *   `left` mirrors only the lateral sway on the same seed.
   * @returns A plan with a `settled` event and both foot-plant windows.
   * @throws {AutoMovieMotionHumanRefusal} On an inadmissible entry, duration or
   *   sway, as described on the stand law.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>,
    side: AutoMovieHumanSide = "right",
  ): IAutoMovieMotionHumanActionPlan {
    return side === "right"
      ? quietStand.plan(context)
      : AutoMovieMotionHumanAuthoring.act(context, act(context, side));
  }

  /** The stand's entry posture and each foot's entry and settled placements. */
  export type IFootprints = geometry.IFootprints;
  /** Prepares fixed standing geometry before choosing the duration. */
  export import prepare = geometry.prepare;
  /** Default duration in seconds. */
  export import SECONDS = geometry.SECONDS;
  /** The settling duration in seconds, limited by the hold. */
  export import SETTLE = geometry.SETTLE;
  /** Elite sway amplitude in RMS metres along each horizontal axis. */
  export import SWAY = geometry.SWAY;
  /** Upper frequency of sway in hertz. */
  export import SWAY_FREQUENCY = geometry.SWAY_FREQUENCY;
  /** Relaxed elbow flexion in clinical degrees. */
  export import ELBOW = geometry.ELBOW;
  /** Foot progression angle in degrees outward from the heading. */
  export import TOE_OUT = geometry.TOE_OUT;
  /** Pelvis drop below full extension, in metres. */
  export import DROP = geometry.DROP;
  /** Relaxed angles for the body's arms and hands in clinical degrees. */
  export import relaxed = geometry.relaxed;
  /** Relaxed shoulder abduction in degrees for this body. */
  export import abduction = geometry.abduction;
  /** Generic relaxed arm angles in clinical degrees when a body is unavailable. */
  export import RELAXED = geometry.RELAXED;
  /** Steady ankle targets in world metres, at the entry plants when present. */
  export import feet = geometry.feet;
  /** Places a standing pelvis in world metres for the given ankle targets. */
  export import root = geometry.root;
  /** Gives planted leg goals for the supplied root, heading and ankle targets. */
  export import legs = geometry.legs;
  /** Prepares leg goals for repeated evaluation at one heading in degrees. */
  export import prepareLegs = geometry.prepareLegs;
  /**
   * Gives a relaxed stance at a floor point in world metres and heading in
   * degrees.
   */
  export import posture = geometry.posture;
  /** Gives a stance at a floor point and heading using the supplied arm angles. */
  export import stance = geometry.stance;
  /** Reads foot placements at the start and end of quiet standing. */
  export import footprints = geometry.footprints;
}

const quietStand: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanStand.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: stand.name,
    interrupts: stand.interrupts,
    yields: stand.yields,
    plan: act,
  });

/*
 * The stand's act: the settle and the quiet hold after it, on the standing
 * base.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>,
  side: AutoMovieHumanSide = "right",
): IAutoMovieMotionHumanAuthoring.IAct {
  const { hold = stand.SECONDS, sway, on } = context.params;
  AutoMovieMotionHumanRefusal.Bound.above("hold", hold, 0, "s");
  const settle: number = Math.min(stand.SETTLE, hold);
  const phases: IAutoMovieMotionHumanPhases<StandInstant> =
    AutoMovieMotionHumanPhases.sequence<StandPhase>(context, {
      phases: [
        { name: "settling", length: settle, fixed: true, event: false },
        { name: "settled", length: hold - settle, fixed: true },
      ],
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.stand(context, {
      phases,
      side,
      ...(sway === undefined ? {} : { sway }),
      ...(on === undefined ? {} : { on: on.prop }),
    }),
    parts: [],
  };
}

/*
 * The stand's phases.
 */
type StandPhase = "settling" | "settled";

/*
 * The stand's instants.
 */
type StandInstant = StandPhase | "start" | "end";
