import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanMartialArt,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { actBySide } from "../guard-pose/actBySide";
import { performLayered } from "../layered-action/performLayered";
import { FORM_PLACES } from "./FORM_PLACES";
import { guardPlace } from "./guardPlace";
import { holdForm } from "./holdForm";
import { FORM } from "./martial-art-stance-forms/FORM";
import type { IForm } from "./martial-art-stance-forms/IForm";
import type { Kind } from "./martial-art-stance-forms/Kind";
import { MARTIAL_ART_RANGES as RANGES } from "./MARTIAL_ART_RANGES";
import { stepStance } from "./stepStance";

type Context =
  IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanMartialArt.IParams>;
type Stage = IAutoMovieMotionHumanReach.IStage<string>;

const SIDES = ["left", "right"] as const;

/** Seconds of the step into and out of the horse and front stances. */
const STEP: number = 0.6;

const CUTS = defineHumanCuts({
  rows: [
    { target: "stand", window: "fromRelax", blend: "smooth" },
    { target: "martialArt", window: "fromRelax", blend: "smooth" },
  ],
});

/** Perform one named form from a quiet stand and return to it. */
export function playMartialArt(
  context: Context,
): ReturnType<typeof performLayered> {
  const { kind } = context.params;
  switch (kind) {
    case "horseStance":
    case "chokuZuki":
      return playHorseStance(context);
    case "taiChiPush":
      return playTaiChiPush(context);
    case "frontStance":
      return playFrontStance(context);
    case "capoeiraGinga":
    case "karateStanceTransfer":
    case "muayThaiStanceReset":
    case "sumoShiko":
    case "taekwondoStanceReset":
    case "taiChiTransfer":
    case "wingChunStance":
    default:
      return playPhrase(context, kind);
  }
}

/** Stand wide and low, alone or under alternating straight punches. */
function playHorseStance(context: Context): ReturnType<typeof performLayered> {
  const { kind, hold = 1, count = 4 } = context.params;
  const punches: number = kind === "chokuZuki" ? count : 0;
  const beat: IAutoMovieMotionHumanPhases.Length = {
    type: "range",
    range: RANGES.punch,
  };
  // A punch extends over one beat, stays the next and draws back over the one
  // after, while the other fist extends.
  const beats: readonly string[] = Array.from(
    { length: 2 * punches },
    (_, index) => `beat${index + 1}`,
  );
  return perform(context, {
    phases: [
      { name: "prepare", length: STEP, event: false },
      {
        name: "ready",
        ...(punches === 0 ? { length: hold, still: true } : { length: beat }),
      },
      ...beats.map((name) => ({ name, length: beat, event: false })),
      { name: "relax", length: STEP },
    ],
    stance: stepStance({
      lead: "left",
      x: { shares: { shoulderHalfWidth: 2 }, factor: RANGES.horseWidth },
      lift: 0.03,
      depth: { shares: { thigh: 1 }, factor: RANGES.horseSink },
    }),
    ...(punches === 0
      ? {}
      : {
          arms: {
            shape: "fist" as const,
            elbow: "tucked" as const,
            stages: (side) => punchAlternately(side, punches),
          },
        }),
  });
}

/** One fist's punches, the right first, each drawn back as the other extends. */
function punchAlternately(
  side: AutoMovieHumanSide,
  count: number,
): readonly Stage[] {
  function at(beat: number): string {
    return beat === 0 ? "ready" : beat > 2 * count ? "relax" : `beat${beat}`;
  }
  function chamber(from: number, until: number): Stage {
    return from === until
      ? holdForm(side, FORM_PLACES.chamber, at(from))
      : holdForm(side, FORM_PLACES.chamber, at(from), at(until));
  }
  const last: number = 2 * count + 1;
  const own: readonly number[] = Array.from(
    { length: count },
    (_, punch) => punch,
  ).filter((punch) => (punch % 2 === 0) === (side === "right"));
  return [
    chamber(0, own[0] === undefined ? last : 2 * own[0]),
    ...own.flatMap((punch) => [
      holdForm(side, FORM_PLACES.punch, at(2 * punch + 1), at(2 * punch + 2)),
      chamber(2 * punch + 3, punch + 2 < count ? 2 * punch + 4 : last),
    ]),
  ];
}

/** Step into a bow stance, push both palms out and draw them back. */
function playTaiChiPush(context: Context): ReturnType<typeof performLayered> {
  const step: IAutoMovieMotionHumanPhases.Length = {
    type: "range",
    range: RANGES.taiChiStep,
  };
  const push: IAutoMovieMotionHumanPhases.Length = {
    type: "range",
    range: RANGES.taiChiPush,
  };
  return perform(context, {
    phases: [
      { name: "prepare", length: step, event: false },
      { name: "ready", length: push },
      { name: "stroke", length: push },
      { name: "relax", length: step },
    ],
    stance: stepStance({
      lead: "left",
      z: { shares: { stature: 1 }, factor: RANGES.taiChiStride },
      lift: 0.03,
      // Half the step ahead, and a tenth of it more at the push's end.
      weight: [
        shiftTo("ready", "left", 0.5),
        shiftTo("stroke", "left", 0.6),
        shiftTo("relax", "left", 0.5),
      ],
    }),
    arms: {
      shape: "flat",
      elbow: "front",
      stages: (side) => [
        holdForm(side, FORM_PLACES.ready, "ready"),
        holdForm(side, FORM_PLACES.pushed, "stroke"),
        holdForm(side, FORM_PLACES.ready, "relax"),
      ],
    },
  });
}

/** Stand forward over one foot with both fists chambered. */
function playFrontStance(context: Context): ReturnType<typeof performLayered> {
  const share = { type: "range", range: RANGES.frontWeight } as const;
  return perform(context, {
    phases: [
      { name: "prepare", length: STEP, event: false },
      { name: "ready", length: context.params.hold ?? 1, still: true },
      { name: "relax", length: STEP },
    ],
    stance: byLead(context, (lead) =>
      stepStance({
        lead,
        z: { shares: { stature: 1 }, factor: RANGES.frontStride },
        lift: 0.03,
        weight: [
          { time: "ready", side: lead, share },
          { time: "relax", side: lead, share },
        ],
      })),
    arms: {
      shape: "fist",
      elbow: "tucked",
      stages: (side) => [holdForm(side, FORM_PLACES.chamber, "ready", "relax")],
    },
  });
}

/**
 * Step into a style's stance, shift the weight forward and back, hold the second
 * stance and return.
 */
function playPhrase(
  context: Context,
  kind: Kind,
): ReturnType<typeof performLayered> {
  const form: IForm = FORM[kind];
  const [ready, forward, back] = form.weight;
  function paced(seconds: number): IAutoMovieMotionHumanPhases.Length {
    return { type: "range", range: RANGES.tempo, share: seconds };
  }
  return perform(context, {
    phases: [
      { name: "prepare", length: paced(form.step), event: false },
      { name: "ready", length: paced(form.shift[0]) },
      { name: "stroke", length: paced(form.shift[1]) },
      { name: "strokeEnd", length: context.params.hold ?? 1, still: true },
      { name: "relax", length: paced(form.step) },
    ],
    stance: byLead(context, (lead) => {
      const outward: number = lead === "left" ? 1 : -1;
      return stepStance({
        lead,
        ...(form.lateral
          ? {
              x: {
                from: {
                  type: "site",
                  site: lead === "left" ? "ballLeft" : "ballRight",
                },
                shares: { stature: outward * form.stride },
                factor: RANGES.depth,
              },
            }
          : {
              // A step back goes behind the middle of the stance.
              ...(form.stride < 0
                ? { x: { shares: { hipHalfWidth: outward } } }
                : {}),
              z: { shares: { stature: form.stride }, factor: RANGES.depth },
            }),
        lift: form.lift ?? 0.025,
        depth: {
          type: "knee",
          degrees: { type: "range", range: RANGES.depth, share: form.knee },
        },
        weight: [
          shiftTo("ready", lead, ready),
          shiftTo("stroke", lead, ready + forward),
          shiftTo("strokeEnd", lead, ready + forward - back),
          shiftTo("relax", lead, ready + forward - back),
        ],
      });
    }),
    turns: ([
      [form.turn[0], "start", "ready"],
      [form.turn[1], "stroke", "strokeEnd"],
    ] as const)
      .filter(([degrees]) => degrees !== 0)
      .map(([degrees, start, time]) =>
        byLead(context, (lead) => turnAway(lead, degrees, start, time))),
    arms: {
      shape: form.arms === "taiChi" ? "flat" : "fist",
      elbow: form.arms === "taiChi" ? "front" : "tucked",
      stages: (side, lead) => carryPhrase(form.arms, side, lead),
      leading: true,
    },
  });
}

/** One arm's places through a linked phrase. */
function carryPhrase(
  carriage: IForm["arms"],
  side: AutoMovieHumanSide,
  lead: AutoMovieHumanSide,
): readonly Stage[] {
  const { karateNear, karateFar, taiChiNear, taiChiFar } = FORM_PLACES;
  if (carriage === "taiChi")
    return [
      holdForm(side, taiChiNear, "ready"),
      holdForm(side, taiChiFar, "stroke"),
      holdForm(side, taiChiNear, "strokeEnd", "relax"),
    ];
  if (carriage === "karate")
    return side === lead
      ? [
          holdForm(side, karateFar, "ready", "stroke"),
          holdForm(side, karateNear, "strokeEnd", "relax"),
        ]
      : [
          holdForm(side, karateNear, "ready", "stroke"),
          holdForm(side, karateFar, "strokeEnd", "relax"),
        ];
  return [holdForm(side, guardPlace(carriage, side, lead), "ready", "relax")];
}

/** A stance, the turns over it and what the arms do. */
interface IFormDeclaration {
  /** The form's clock. */
  phases: IAutoMovieMotionHumanPhases.ISequence<string>["phases"];

  /** The steps, the depth and the weight. */
  stance: IAutoMovieMotionHumanOperand<string>;

  /** The body's turns over the stance; none when absent. */
  turns?: readonly IAutoMovieMotionHumanOperand<string>[];

  /** Both arms; they hang when absent. */
  arms?: {
    /** The hand both arms hold. */
    shape: IAutoMovieMotionHumanHand.Shape;

    /** Where both elbows bend. */
    elbow: "tucked" | "front";

    /** The places one arm passes, given the leading foot. */
    stages: (
      side: AutoMovieHumanSide,
      lead: AutoMovieHumanSide,
    ) => readonly Stage[];

    /** Whether the places follow the leading foot. */
    leading?: true;
  };
}

function perform(
  context: Context,
  { phases, stance, turns = [], arms }: IFormDeclaration,
): ReturnType<typeof performLayered> {
  const { manner } = context.params;
  return performLayered<string>(context, {
    family: "martialArt",
    interrupts: CUTS,
    timing: { phases, ...(manner === undefined ? {} : { manner }) },
    body: [stance, ...turns],
    limbs: arms === undefined ? [] : declareArms(context, arms),
  });
}

/** Both arms through the places the form gives them. */
function declareArms(
  context: Context,
  arms: NonNullable<IFormDeclaration["arms"]>,
): IAutoMovieMotionHumanOperand<string>[] {
  return SIDES.map((side) => {
    function arm(lead: AutoMovieHumanSide): IAutoMovieMotionHumanOperand<string> {
      return AutoMovieMotionHumanReach.arm<string>({
        side,
        stages: arms.stages(side, lead),
        back: "end",
        shape: arms.shape,
        elbow: { type: "preset", preset: arms.elbow },
        // The form holds its stance: no arm recruits a lean or a step.
        recourse: [],
      });
    }
    return arms.leading === true ? byLead(context, arm) : arm("left");
  });
}

/**
 * State an operation for the leading foot, which is the one named, else the
 * foot opposite the dominant hand.
 */
function byLead(
  context: Context,
  build: (lead: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<string>,
): IAutoMovieMotionHumanOperand<string> {
  return context.params.lead !== undefined
    ? build(context.params.lead)
    : actBySide({ type: "dominant", limb: "hand", other: true }, build);
}

/** Stand the hips a share of the way from the rear foot to the lead one. */
function shiftTo(
  time: string,
  lead: AutoMovieHumanSide,
  way: number,
): IAutoMovieMotionHumanBase.IWeight<string> {
  return {
    time,
    side: way < 0.5 ? AutoMovieMotionHumanDominance.other(lead) : lead,
    share: Math.abs(2 * way - 1),
  };
}

/** Turn the body away from the leading foot until the form returns. */
function turnAway(
  lead: AutoMovieHumanSide,
  degrees: number,
  start: string,
  time: string,
): IAutoMovieMotionHumanOperand<string> {
  return AutoMovieMotionHumanTrunk.turn<string>({
    start,
    end: "end",
    rise: { start, end: time },
    fall: { start: "relax", end: "end" },
    by: { type: "yaw", degrees: lead === "left" ? -degrees : degrees },
    righting: true,
  });
}
