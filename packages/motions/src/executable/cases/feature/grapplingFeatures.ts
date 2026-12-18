import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGrappling } from "../../../templates/interaction/grappling/AutoMovieMotionHumanGrappling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A clinch is taken on a partner within reach, held for the seconds asked once
 * both hands have closed, and let go: both palms lie on the partner's nape for
 * the plum, and the grip of a restraint is held three seconds.
 */
export function grapplingFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "grappling-clinch-plum",
      performers: FACING_PAIR,
      composition: clinched("plum", 2),
      promises: [
        ...gripped(2),
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmLeft" },
          b: { type: "region", subject: "b", region: "nape" },
          during: { type: "at", instants: [READY] },
        },
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "region", subject: "b", region: "nape" },
          during: { type: "at", instants: [READY] },
        },
      ],
    },
    {
      // The hold is the author's: a longer one lasts as long.
      name: "grappling-clinch-plum-held-longer",
      performers: FACING_PAIR,
      composition: clinched("plum", 3.5),
      promises: gripped(3.5),
    },
    {
      // From behind the partner, as the headlock asks.
      name: "grappling-headlock-from-behind",
      performers: BEHIND_PAIR,
      composition: clinched("headlock", 2),
      promises: gripped(2),
    },
    restrained(),
    seized("grab", AutoMovieMotionHumanGrappling.grab, "palmRight", "shoulderLeft"),
    seized("hairPull", AutoMovieMotionHumanGrappling.hairPull, "indexTipRight", "crown"),
  ];
}

/** A restraint is the clinch held three seconds. */
function restrained(): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: "restrain",
  });
  return {
    name: "grappling-restrain",
    performers: FACING_PAIR,
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "restrain",
        template: AutoMovieMotionHumanGrappling.restrain,
        params: { partner: "b", grip: "collarSleeve" },
      })
      .with(standing()).node,
    promises: [
      { type: "order", instants: [at("ready"), at("relax")] },
      {
        type: "last",
        from: at("ready"),
        to: at("relax"),
        minimum: 3 - ROUNDING,
        maximum: 3 + ROUNDING,
      },
    ],
  };
}

/** One hand closes on the partner's region and holds it, then lets go. */
function seized(
  name: "grab" | "hairPull",
  template: typeof AutoMovieMotionHumanGrappling.grab,
  part: "palmRight" | "indexTipRight",
  region: "shoulderLeft" | "crown",
): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action: name,
  });
  return {
    name: `grappling-${name}`,
    performers: FACING_PAIR,
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name,
        template,
        params: {
          target: { kind: "person", subject: "b", region },
          hand: "right",
        },
      })
      .with(standing()).node,
    promises: [
      { type: "order", instants: [at("ready"), at("strokeEnd"), at("relax")] },
      {
        type: "meet",
        a: { type: "region", subject: "a", region: part },
        b: { type: "region", subject: "b", region },
        during: { type: "at", instants: [at("ready")] },
      },
    ],
  };
}

/** The partner stands still throughout. */
function standing(): ReturnType<typeof AutoMovieMotionHumanChain.subject> {
  return AutoMovieMotionHumanChain.subject("b").play({
    name: "stand",
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold: 8 },
  });
}

/** Both hands have closed at `ready` and let go at `relax`, `hold` seconds on. */
function gripped(hold: number): readonly IMotionFeaturePromise[] {
  return [
    { type: "order", instants: [READY, RELAX] },
    {
      type: "last",
      from: READY,
      to: RELAX,
      minimum: hold - ROUNDING,
      maximum: hold + ROUNDING,
    },
  ];
}

/** Stand, then clinch the partner with the grip and hold given. */
function clinched(
  grip: "plum" | "collarSleeve" | "headlock",
  hold: number,
): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 0.3 },
    })
    .play({
      name: "clinch",
      template: AutoMovieMotionHumanGrappling.clinch,
      params: { partner: "b", grip, hold },
    })
    .with(
      AutoMovieMotionHumanChain.subject("b").play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold: 8 },
      }),
    ).node;
}

/** The instant both hands have closed. */
const READY: IMotionFeatureCase.IEvent = {
  type: "event",
  subject: "a",
  event: "ready",
  action: "clinch",
};

/** The instant they let go. */
const RELAX: IMotionFeatureCase.IEvent = {
  type: "event",
  subject: "a",
  event: "relax",
  action: "clinch",
};

/** Two average people 0.45 m apart, face to face. */
const FACING_PAIR: IMotionFeatureCase["performers"] = [
  { subject: "a", body: "m-average" },
  { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.45 }, yaw: 180 },
];

/** The partner stands ahead of the first performer, turned away from them. */
const BEHIND_PAIR: IMotionFeatureCase["performers"] = [
  { subject: "a", body: "m-average" },
  { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.45 }, yaw: 0 },
];

/** The seconds a clock reading may differ by, as the lead cases allow. */
const ROUNDING: number = Math.sqrt(Number.EPSILON);
