import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanCrouch,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBalance } from "../../authoring/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";
import { HumanHand } from "../../posture/internal/HumanHand";

/*
 * A crouch or a squat held in place: the hips sink over the planted feet to a
 * knee flexion the depth names, the trunk inclines over the feet, the hands
 * come to rest on the thighs above the knees, the body holds, then stands
 * again.
 *
 * The depth is a knee flexion, not a height, so one depth fits every body:
 * `partial` is the parallel squat of about 100 degrees (Escamilla 2001, Med Sci
 * Sports Exerc 33:127) and `full` the deep squat at the knee's range end of 150
 * degrees, inside the 141.6 degrees measured in kneeling (Acker et al. 2011, J
 * Arthroplasty 26:319) and below the 157 +- 6 degrees of a heels-up squat
 * (Hemmerich et al. 2006, J Orthop Res 24:770). The legs, the hips' place over
 * the ankles, the heel's rise once the ankle reaches its range and the joints'
 * measured order on the way down are `AutoMovieMotionHumanTrunk.crouch`'s. A
 * full squat raises the heels unless the author keeps them flat, and a full
 * squat with flat heels, whose thighs would pass the hip's flexion range, is
 * refused on `heels`.
 *
 * The trunk inclines to the squat's measured key (`INCLINE`), shared by the
 * lumbopelvic rhythm, and the palms rest on the thighs' fronts half the body's
 * own hand length above the knees (the place `aboveKnee`), as people support the
 * trunk on the thighs "just above the knee" (Kingma, Faber and van Dieen 2016,
 * J Biomech 49:881), bearing there from the lowest pose until the rise starts. The descent takes 1.0 s for a partial
 * squat (half a self-paced repetition, Hannan and King 2022) and that times
 * the square root of the full squat's greater knee travel, about 1.22 s, for a
 * full one (`DESCENT`) at the reference hip height (`REFERENCE_HIP`), scaled
 * by the square root of the hip height (dynamic similarity, Alexander 1984);
 * the manner times the moving phases, the hold lasts `hold` seconds and the
 * rise as long as the descent. An authored balance turns the trunk to keep the
 * centre over the feet (`AutoMovieMotionHumanBalance.keep`).
 *
 * Events: `descend` at the start, `lowest`, `ascend`.
 */
export const crouch: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCrouch.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "crouch",
    // A crouch stands up at any time, and kneels or handles a low thing from
    // its lowest pose.
    interrupts: {
      stand: [
        {
          window: { start: 0, end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("deliberate"),
        },
      ],
      crouch: [
        { window: { start: "ascend", end: 1 }, kind: "inertialize", entry: 0 },
      ],
      kneel: [lowest()],
      pickUp: [lowest()],
      putDown: [lowest()],
    },
    // The feet carry the body, leaving the resting arms and head to overlays.
    yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"],
    // The trunk's inclination peaks near the deepest posture (Kasahara et al.
    // 2024), so an authored balance turns the trunk while the low pose holds.
    balance: { by: "trunk", from: { event: "lowest" }, to: { event: "ascend" } },
    plan: act,
  });

/*
 * Knee flexion at the lowest pose by depth, degrees (Escamilla 2001; the
 * range table's end for `full`).
 */
const KNEE: Readonly<Record<IAutoMovieMotionHumanCrouch.Depth, number>> = {
  partial: 100,
  full: 150,
};

/*
 * Forward inclination at the lowest pose, degrees from standing. The parallel
 * squat takes the measured 34.7 degree mean at 107.2 degrees of knee flexion
 * (Kasahara et al. 2024, doi:10.5114/jhk/183066). The deep squat takes the 33.2
 * and 32.6 degree bilateral means of the C7-L5 segment (Endo, Miura and
 * Sakamoto 2020, Table 1, doi:10.1589/jpts.32.391).
 */
const INCLINE: Readonly<Record<IAutoMovieMotionHumanCrouch.Depth, number>> = {
  partial: 34.7,
  full: (33.2 + 32.6) / 2,
};

/*
 * Descent seconds by depth at `REFERENCE_HIP`: a partial squat's half of a
 * self-paced bodyweight squat, 1.92 +- 0.27 s a repetition (Hannan and King
 * 2022, Int J Sports Phys Ther 17:1075); a full squat's from it by the square
 * root of the knee's travel, the time of a minimum-jerk movement of bounded
 * peak acceleration growing with the square root of its amplitude (Flash and
 * Hogan 1985).
 */
const DESCENT: Readonly<Record<IAutoMovieMotionHumanCrouch.Depth, number>> = {
  partial: 1.0,
  full: 1.0 * Math.sqrt(KNEE.full / KNEE.partial),
};

/*
 * The hip height `DESCENT` is stated for, metres: Winter's greater-trochanter
 * height, 0.530 of stature (Winter, Biomechanics and Motor Control of Human
 * Movement, after Drillis and Contini 1966), of the mean stature of United
 * States men aged 20 and over, 175.3 cm (Fryar et al. 2021, Vital Health Stat
 * 3(46), Table 11), the reference every dynamically similar timing is stated
 * at.
 */
const REFERENCE_HIP: number = 0.53 * 1.753;

/*
 * A crouch's act: descend, hold, rise over a stand; the trunk owner's knee
 * crouch on the whole window, rising over the descent and falling over the
 * rise; the palms borne flat on the thighs while the low pose holds; a balance
 * kept when the author asks for one.
 * Parameter context: The authored depth, heels, hold, manner and balance.
 * Returns: The act.
 * When the hold is negative, a full squat keeps its heels flat, or the
 * balance names another part than the trunk.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrouch.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const depth: IAutoMovieMotionHumanCrouch.Depth = context.params.depth ?? "partial";
  const heels: IAutoMovieMotionHumanCrouch.Heels =
    context.params.heels ?? (depth === "full" ? "up" : "flat");
  const hold: number = HumanBound.least("hold", context.params.hold ?? 1, 0, "s");
  const down: number =
    DESCENT[depth] * Math.sqrt(context.body.measure.hipHeight / REFERENCE_HIP);
  const phases: IAutoMovieMotionHumanPhases<CrouchInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      ...(context.params.manner === undefined
        ? {}
        : { manner: context.params.manner }),
      phases: [
        { name: "descend", length: down },
        { name: "lowest", length: hold, still: true },
        { name: "ascend", length: down },
      ],
    });
  const lower: IAutoMovieMotionHumanAuthoring.IPart = knees(context, {
    phases,
    depth,
    heels,
  });
  // The palm's place on the thigh: the named place on its front, half the
  // body's own hand length above the knee; the bearing palm lies flat, free to
  // turn about its own normal, as a bearing hand lies (`Bearing.bear`). It
  // comes onto the thigh and leaves it in a straight line along the thigh's
  // normal over the last and first half hand length (the goal's `setback` and
  // `retreat` along its default approach, into the surface), as a planner
  // approaches a grasp and retreats from it (MoveIt's pre-grasp approach and
  // post-grasp retreat; the length is provisional, as the fist bump's), so
  // the thumb and fingers never sweep through the thigh on the way. The rest
  // is declared on the performer's own thigh (`thighFront`), where the hand
  // is meant to lie.
  function rest(side: AutoMovieHumanSide): IAutoMovieMotionHumanAuthoring.IPart[] {
    const along: number = context.body.measure.hand / 2;
    const duration: number = phases.duration;
    return [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side,
        shape: "flat",
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side, surface: "palm" },
              target: { type: "place", name: "aboveKnee", side },
              align: "contact",
              freedom: {
                type: "slab",
                normal: AutoMovieEngineVector3.normalize(
                  HumanHand.offset(context.body, side, "palm", "flat").normal,
                ),
              },
              setback: along,
              retreat: along,
            },
            at: "lowest",
            until: "ascend",
          },
        ],
        back: "end",
      }),
      AutoMovieMotionHumanAuthoring.part({
        contacts: [
          {
            part: `${side}Hand`,
            kind: "bear",
            from: phases.at("lowest") / duration,
            to: phases.at("ascend") / duration,
            support: {
              kind: "person",
              subject: context.subject,
              type: "region",
              region: side === "left" ? "thighFrontLeft" : "thighFrontRight",
            },
          },
        ],
      }),
    ];
  }
  return {
    phases,
    base: AutoMovieMotionHumanBase.stand(context, { phases }),
    decisive: "lowest",
    parts: [
      lower,
      ...rest("left"),
      ...rest("right"),
      ...balanced(context, phases),
    ],
  };
}

/*
 * The trunk owner's knee crouch over the whole act, reaching its depth over
 * the descent and leaving it over the rise. A knee depth the hip's flexion
 * range leaves no room for is the author's heels or depth, so the owner's
 * refusal is restated on the law's own axes, its measurement kept.
 */
function knees(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrouch.IParams>,
  props: {
    phases: IAutoMovieMotionHumanPhases<CrouchInstant>;
    depth: IAutoMovieMotionHumanCrouch.Depth;
    heels: IAutoMovieMotionHumanCrouch.Heels;
  },
): IAutoMovieMotionHumanAuthoring.IPart {
  try {
    return AutoMovieMotionHumanTrunk.crouch(context, {
      phases: props.phases,
      from: "descend",
      to: "end",
      rise: props.phases.at("lowest") - props.phases.at("descend"),
      fall: props.phases.at("end") - props.phases.at("ascend"),
      depth: { type: "knee", degrees: KNEE[props.depth], heels: props.heels },
      pitch: INCLINE[props.depth],
    });
  } catch (error: unknown) {
    if (
      !(error instanceof AutoMovieMotionHumanRefusal) ||
      error.axis !== "depth.degrees"
    )
      throw error;
    const raise: boolean = props.heels === "flat";
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: raise ? "heels" : "depth",
      value: raise ? props.heels : props.depth,
      feasible: {
        kind: "alternatives",
        values: raise ? ["up"] : ["partial"],
      },
      reason: `a ${props.depth} crouch with the heels ${props.heels} leaves the hip no room: ${error.reason}`,
      fix: raise
        ? 'raise the heels (heels: "up") for a full squat, or crouch partial'
        : "crouch partial",
    });
  }
}

/*
 * The authored balance, kept by the trunk over the law's window or the
 * author's own events; none unless the author asks.
 */
function balanced(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrouch.IParams>,
  phases: IAutoMovieMotionHumanPhases<CrouchInstant>,
): IAutoMovieMotionHumanAuthoring.IPart[] {
  const balance: IAutoMovieMotionHumanBalance | undefined = context.params.balance;
  if (balance === undefined) return [];
  if (balance.by !== undefined && balance.by !== "trunk")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "balance.by",
      value: balance.by,
      feasible: { kind: "alternatives", values: ["trunk"] },
      reason:
        "a crouch keeps its centre over the feet through the lumbar joint above its planted legs",
      fix: 'give "trunk" for balance.by',
    });
  return [
    AutoMovieMotionHumanBalance.keep(context, {
      phases,
      by: "trunk",
      from: bound(balance.from, "lowest", "balance.from"),
      to: bound(balance.to, "ascend", "balance.to"),
    }),
  ];
}

/*
 * A balance bound as one of the crouch's instants: its own event, or the
 * law's default when absent.
 */
function bound(
  value: IAutoMovieMotionHumanBalance.IBound | undefined,
  fallback: CrouchInstant,
  axis: string,
): CrouchInstant {
  if (value === undefined) return fallback;
  const own: boolean = value.of === undefined && (value.index ?? 0) === 0;
  if (own && (INSTANTS as readonly string[]).includes(value.event))
    return value.event as CrouchInstant;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value: value.event,
    feasible: { kind: "alternatives", values: [...INSTANTS] },
    reason: `a crouch's balance is bounded by its own events, and ${value.of === undefined ? "" : `${value.of}'s `}${value.event} is not one`,
    fix: "bound the balance by one of the crouch's own events",
  });
}

/*
 * A cut to a low-posture action from the lowest pose.
 */
function lowest(): IAutoMovieMotionHumanInterruptRow {
  return {
    window: { start: "lowest", end: "ascend" },
    kind: "inertialize",
    entry: 0,
    blend: AutoMovieMotionHumanCut.blend("deliberate"),
  };
}

/*
 * The crouch's instants.
 */
const INSTANTS: readonly CrouchInstant[] = ["start", "descend", "lowest", "ascend", "end"];

/*
 * The crouch's instants.
 */
type CrouchInstant = "start" | "descend" | "lowest" | "ascend" | "end";
