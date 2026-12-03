import type {
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/** Gymnastics actions on staged apparatus. */
export namespace AutoMovieMotionHumanApparatus {
  /** Apparatus that can carry a bilateral hold. */
  export type Apparatus = "bar" | "rings" | "pommel" | "beam";

  /** A contact site on a named piece of apparatus. */
  export interface ISite extends IAutoMovieMotionFrameTargetSite {
    /** The apparatus's scene subject. */
    entity: string;
  }

  /** A site or a material offset, such as a hand's place along a bar. */
  export type Target = ISite | IAutoMovieMotionFrameTargetOffset<ISite>;

  /** Stage a fixed apparatus hold near the performer's entry posture. */
  export interface IHold {
    /** Selects which body parts bear and how they contact the apparatus. */
    apparatus: Apparatus;

    /** The left hand or foot's contact in the fixture's frame. */
    left: Target;

    /** The right hand or foot's contact in the fixture's frame. */
    right: Target;

    /** Seconds to settle onto both contacts, greater than zero. */
    approach: number;

    /** Seconds to retain the contacts, greater than zero. */
    hold: number;

    /** A preferred posture for the support fit. Omit to use the entry pose. */
    prefer?: IAutoMovieMotionHumanLieDown.IPose;
  }

  /** A body hanging on an entered grip or two co-axial grips. */
  export interface ISwing {
    /** The existing hand contacts on the fixed horizontal hinge. */
    grips: readonly [IGrip, ...IGrip[]];

    /** The entry's angle from bottom, in degrees, between 0 and 180 exclusive. */
    amplitude: number;

    /** Seconds displayed from the opening turning point, positive and finite. */
    seconds: number;
  }

  /** One hand's entered grip on the apparatus. */
  export interface IGrip {
    /** The hand that bears on the grip. */
    side: "left" | "right";

    /** The grip site, with +X along the hinge for a one-handed swing. */
    target: ISite;
  }

  /**
   * Settle onto two fixed gymnastics contacts and retain them.
   *
   * Stage the body close to the supported posture before entry. Choose two
   * overhead grips for `bar` or `rings`, two palm supports for `pommel`, or
   * two planted feet along the top of a `beam`. For still rings, stage each
   * ring's grip at its settled position. For pommel support, stage the legs
   * clear of the horse.
   *
   * Both contacts start at `supported`, the decisive instant, and remain at
   * `held`, the end. Terminal cuts preserve the grips on bar or rings, or the
   * stance foot on beam. Pommel support must finish before a successive act.
   * The two durations are fixed scene cues, independent of skill and seed.
   *
   * @see https://members.loria.fr/kbouyarmane/RSJ_2010.pdf
   * @param context The occurrence, with the apparatus sites and hold clock.
   * @returns The prepared supported motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `approach` or `hold`
   *   at zero or below, `parameter` on a hold target on the performer, or
   *   `reach` on `stances` when the contacts cannot be reached together.
   */
  export function hold(
    context: IAutoMovieMotionHumanActionContext<IHold>,
  ): IAutoMovieMotionHumanPrepared {
    const { apparatus, left, right, approach, hold, prefer }: IHold =
      context.params;
    const support: ISupport = SUPPORT[apparatus];
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "supported" | "held" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "approach",
            approach,
            0,
            "s",
          ),
          event: false,
          fixed: true,
        },
        {
          name: "supported",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "hold",
            hold,
            0,
            "s",
          ),
          fixed: true,
        },
        { name: "held", length: 0 },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.hang(context, {
        phases,
        stances: [
          {
            time: "supported",
            holds: [
              {
                effector: { type: support.effector, side: "left" },
                target: left,
                kind: support.kind,
              },
              {
                effector: { type: support.effector, side: "right" },
                target: right,
                kind: support.kind,
              },
            ],
            ...(prefer === undefined ? {} : { prefer }),
          },
        ],
      }),
      parts: [],
      interrupts: support.interrupts,
      decisive: "supported",
    });
  }

  /**
   * Swing beneath stationary horizontal grips and keep holding them.
   *
   * Enter hanging from the prescribed high bar or fixed trapeze bar, with the
   * body at the initial turning point. The swing holds the entry's shape
   * and emits `bottom1`, `bottom2` and so on for each crossing in the fixed
   * window. A terminal cut retains the grips.
   *
   * @see https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/examples/pendulum/pendulum_plant.cc#L48-L63
   * @param context The occurrence with its entered grips and displayed window.
   * @returns The prepared swing on the hanging base.
   * @throws {AutoMovieMotionHumanRefusal} `base` for an unsupported entry,
   *   `reach` on `holds` for absent or nonstationary grips, or `parameter`
   *   for an invalid duration, amplitude or opening angle.
   */
  export function swing(
    context: IAutoMovieMotionHumanActionContext<ISwing>,
  ): IAutoMovieMotionHumanPrepared {
    const { seconds, amplitude, grips }: ISwing = context.params;
    const phases: IAutoMovieMotionHumanPhases<"start" | "swing" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "swing", length: seconds, fixed: true, event: false },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.swing(context, {
        phases,
        start: "start",
        end: "end",
        amplitude,
        holds: grips.map(({ side, target }): IAutoMovieMotionHumanBase.IHold => ({
          effector: { type: "hand", side },
          target,
          kind: "grip",
        })),
      }),
      parts: [],
      interrupts: {
        any: [
          {
            window: { start: 1, end: 1 },
            kind: "inertialize",
            entry: 0,
            keep: ["grip"],
          },
        ],
      },
    });
  }
}

/** One pair of bilateral support sites and its legal exit cuts. */
interface ISupport {
  effector: "hand" | "foot";
  kind: NonNullable<IAutoMovieMotionHumanBase.IHold["kind"]>;
  interrupts: IAutoMovieMotionHumanPreparedCuts;
}

/** Bar and still rings use the same suspended support. */
const SUSPENDED: ISupport = {
  effector: "hand",
  kind: "grip",
  interrupts: {
    any: [
      {
        window: { start: "held", end: 1 },
        kind: "inertialize",
        entry: 0,
        keep: ["grip"],
      },
    ],
  },
};

/** Contact modes for each fixture. */
const SUPPORT: Readonly<
  Record<AutoMovieMotionHumanApparatus.Apparatus, ISupport>
> = {
  bar: SUSPENDED,
  rings: SUSPENDED,
  pommel: { effector: "hand", kind: "bear", interrupts: {} },
  beam: {
    effector: "foot",
    kind: "bear",
    interrupts: {
      any: [
        {
          window: { start: "held", end: 1 },
          kind: "inertialize",
          entry: 0,
          keep: ["stanceFoot"],
        },
      ],
    },
  },
};
