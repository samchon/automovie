import { AutoMovieArchetypeFoldingKnife } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGrappling } from "../../../templates/interaction/grappling/AutoMovieMotionHumanGrappling";
import { AutoMovieMotionHumanHostage } from "../../../templates/interaction/grappling/AutoMovieMotionHumanHostage";
import { AutoMovieMotionHumanSocial } from "../../../templates/interaction/social/AutoMovieMotionHumanSocial";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A clinch is taken on a partner within reach, held for the seconds asked once
 * both hands have closed, and let go: both palms lie on the partner's nape for
 * the plum, the headlock's arm takes the far side of the neck and its other
 * palm the back of the head, and the grip of a restraint is held three seconds.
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
    restrained(),
    seized("grab", AutoMovieMotionHumanGrappling.grab, "palmRight", "shoulderLeft"),
    seized("hairPull", AutoMovieMotionHumanGrappling.hairPull, "indexTipRight", "crown"),
    {
      // From behind the partner, as the headlock asks: the right arm round the
      // neck takes its far side, and the left palm the back of the head.
      name: "grappling-headlock-from-behind",
      performers: BEHIND_PAIR,
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.3 },
        })
        .play({
          name: "clinch",
          template: AutoMovieMotionHumanGrappling.headlock,
          params: { partner: "b", hand: "right" },
        })
        .with(standing()).node,
      promises: [
        ...gripped(2),
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "region", subject: "b", region: "neckLeft" },
          during: { type: "at", instants: [READY] },
        },
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmLeft" },
          b: { type: "region", subject: "b", region: "headBack" },
          during: { type: "at", instants: [READY] },
        },
      ],
    },
    staged(),
    hostageHeld(),
    hostageDisarmed(),
    ...hostageRefused(),
  ];
}

/**
 * Each hostage action refuses a partner, an anchor or a weapon the scene does
 * not stage, on the parameter that names it.
 */
function hostageRefused(): IMotionFeatureCase[] {
  return [
    {
      name: "grappling-hostage-hold-without-hostage",
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "hold",
        template: AutoMovieMotionHumanHostage.hold,
        params: { partner: "c" },
      }).node,
      promises: [{ type: "refuse", axis: "partner", value: "c" }],
    },
    {
      name: "grappling-hostage-held-without-hold",
      performers: BEHIND_PAIR,
      composition: AutoMovieMotionHumanChain.subject("b")
        .play({
          name: "held",
          template: AutoMovieMotionHumanHostage.held,
          params: { partner: "a", of: "hostageHold" },
        })
        .with(standing("a")).node,
      promises: [{ type: "refuse", axis: "of", value: "hostageHold" }],
    },
    {
      name: "grappling-hostage-yield-without-disarm",
      performers: FACING_PAIR,
      props: [armedKnife()],
      composition: AutoMovieMotionHumanChain.subject("b")
        .play({
          name: "yieldWeapon",
          template: AutoMovieMotionHumanHostage.yieldWeapon,
          params: { partner: "a", of: "disarm", prop: "knife" },
        })
        .with(standing("a")).node,
      promises: [{ type: "refuse", axis: "of", value: "disarm" }],
    },
    {
      name: "grappling-hostage-disarm-unstaged-knife",
      performers: FACING_PAIR,
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          name: "disarm",
          template: AutoMovieMotionHumanHostage.disarm,
          params: { partner: "b", prop: "knife", kind: "knife" },
        })
        .with(standing()).node,
      promises: [{ type: "refuse", axis: "prop", value: "knife" }],
    },
  ];
}

/** A folding knife held at its grip in `b`'s right hand. */
function armedKnife(): NonNullable<IMotionFeatureCase["props"]>[number] {
  return {
    ...AutoMovieMotionHumanObject.prop(
      "knife",
      requireArchetypeFixture(AutoMovieArchetypeFoldingKnife.create()),
      { at: { x: 0, y: 1, z: 0.25 }, yaw: 0, fixed: false },
    ),
    held: { subject: "b", side: "right", site: "grip" },
  };
}

/**
 * A holder behind the hostage holds them and lets go, and the hostage, who
 * follows the holder's instants, is held and loosed on the same seconds.
 */
function hostageHeld(): IMotionFeatureCase {
  const at = (subject: string, action: string, event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject,
    event,
    action,
  });
  const same = (
    from: IMotionFeatureCase.IEvent,
    to: IMotionFeatureCase.IEvent,
  ): IMotionFeaturePromise => ({
    type: "last",
    from,
    to,
    minimum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
  });
  return {
    name: "grappling-hostage-hold",
    performers: BEHIND_PAIR,
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "hold",
        anchor: "hostageHold",
        template: AutoMovieMotionHumanHostage.hold,
        params: { partner: "b" },
      })
      .with(
        AutoMovieMotionHumanChain.subject("b").play({
          name: "held",
          template: AutoMovieMotionHumanHostage.held,
          params: { partner: "a", of: "hostageHold" },
        }),
      ).node,
    promises: [
      { type: "order", instants: [at("a", "hold", "held"), at("a", "hold", "loosed")] },
      same(at("a", "hold", "held"), at("b", "held", "held")),
      same(at("a", "hold", "loosed"), at("b", "held", "loosed")),
    ],
  };
}

/**
 * A defender takes the knife from the armed partner's right hand: the
 * defender's hand holds it at the end of the film and the partner's no longer
 * does.
 */
function hostageDisarmed(): IMotionFeatureCase {
  const at = (subject: string, action: string, event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject,
    event,
    action,
  });
  const end: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };
  return {
    name: "grappling-hostage-disarm",
    performers: FACING_PAIR,
    props: [armedKnife()],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "disarm",
        anchor: "disarm",
        template: AutoMovieMotionHumanHostage.disarm,
        params: { partner: "b", prop: "knife", kind: "knife" },
      })
      .with(
        AutoMovieMotionHumanChain.subject("b").play({
          name: "yieldWeapon",
          template: AutoMovieMotionHumanHostage.yieldWeapon,
          params: { partner: "a", of: "disarm", prop: "knife" },
        }),
      ).node,
    promises: [
      { type: "order", instants: [at("a", "disarm", "gripped"), at("a", "disarm", "taken")] },
      {
        type: "order",
        instants: [at("b", "yieldWeapon", "gripped"), at("b", "yieldWeapon", "released")],
      },
      {
        type: "contact",
        subject: "a",
        part: "rightHand",
        kind: "grip",
        with: "knife",
        open: true,
        during: { type: "at", instants: [end] },
      },
      {
        type: "contact",
        subject: "b",
        part: "rightHand",
        kind: "grip",
        with: "knife",
        open: false,
        during: { type: "at", instants: [end] },
      },
    ],
  };
}

/**
 * Both roles of a completed shoulder throw, cast by
 * `AutoMovieMotionHumanSocial.grappling()` on their own marks: each actor's
 * accent comes before that actor settles.
 */
function staged(): IMotionFeatureCase {
  const at = (subject: string, event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject,
    event,
    action: "grapple",
  });
  const record = AutoMovieMotionHumanSocial.grappling();
  return {
    name: "grappling-stage-seoi-nage",
    performers: [
      { subject: "a", body: "m-average", at: { x: -0.5, y: 0, z: 0 } },
      { subject: "b", body: "m-average", at: { x: 0.5, y: 0, z: 0 } },
    ],
    composition: AutoMovieMotionHumanChain.together(
      (["initiator", "receiver"] as const).map((role, index) => ({
        chain: AutoMovieMotionHumanChain.subject(index === 0 ? "a" : "b"),
        playing: {
          name: "grapple",
          template: AutoMovieMotionHumanGrappling.grapple,
          params: record.act(
            role,
            { kind: "seoiNage", outcome: "complete" },
            { initiator: "a", receiver: "b" },
          ).params,
        } as never,
      })),
    ).node,
    promises: [
      { type: "order", instants: [at("a", "accent"), at("a", "settled")] },
      { type: "order", instants: [at("b", "accent"), at("b", "settled")] },
    ],
  };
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
function standing(subject: string = "b"): ReturnType<typeof AutoMovieMotionHumanChain.subject> {
  return AutoMovieMotionHumanChain.subject(subject).play({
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
