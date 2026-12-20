import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGrappling } from "../../../templates/interaction/grappling/AutoMovieMotionHumanGrappling";
import { AutoMovieMotionHumanHostage } from "../../../templates/interaction/grappling/AutoMovieMotionHumanHostage";
import { AutoMovieMotionHumanSocial } from "../../../templates/interaction/social/AutoMovieMotionHumanSocial";
import { need } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

export interface IGrapplingStage {
  knife?: IAutoMovieModelDeclaration;
}

/**
 * A clinch is taken on a partner within reach, held for the seconds asked once
 * both hands have closed, and let go: both palms lie on the partner's nape for
 * the plum, the headlock's arm takes the far side of the neck and its other
 * palm the back of the head, and the grip of a restraint is held three seconds.
 */
export function grapplingFeatures(stage: IGrapplingStage = {}): readonly IMotionFeatureCase[] {
  return [
    {
      name: "grappling-clinch-plum",
      location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 30, column: 7 },
      performers: FACING_PAIR,
      composition: clinched(2),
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
      location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 52, column: 7 },
      performers: FACING_PAIR,
      composition: clinched(3.5),
      promises: gripped(3.5),
    },
    restrained(),
    seized("grab", AutoMovieMotionHumanGrappling.grab, "palmRight", "shoulderLeft"),
    seized("hairPull", AutoMovieMotionHumanGrappling.hairPull, "indexTipRight", "crown"),
    {
      // From behind the partner, as the headlock asks: the right arm round the
      // neck takes its far side, and the left palm the back of the head.
      name: "grappling-headlock-from-behind",
      location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 64, column: 7 },
      performers: BEHIND_PAIR,
      composition: [
        AutoMovieMotionHumanChain.subject("a")
          .play({
            id: "stand",
            location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 70, column: 13 },
            ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
          })
          .play({
            id: "clinch",
            location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 75, column: 13 },
            ...AutoMovieMotionHumanGrappling.headlock({
              partner: "b", side: "right", neck: "neckLeft", backOfHead: "headBack",
            }),
          }),
        standing(),
      ],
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
    hostageDisarmed(stage.knife),
    ...hostageRefused(stage.knife),
  ];
}

/**
 * Each hostage action refuses a partner, an anchor or a weapon the scene does
 * not stage, on the parameter that names it.
 */
function hostageRefused(knife?: IAutoMovieModelDeclaration): IMotionFeatureCase[] {
  return [
    {
      name: "grappling-hostage-hold-without-hostage",
      location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 113, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "hold",
        location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 117, column: 9 },
        ...AutoMovieMotionHumanHostage.hold(escort("c", "hold")),
      }),
      promises: [{ type: "refuse", axis: "partner", value: "c" }],
    },
    {
      name: "grappling-hostage-held-without-hold",
      location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 124, column: 7 },
      performers: BEHIND_PAIR,
      composition: [
        AutoMovieMotionHumanChain.subject("b")
          .play({
            id: "held",
            location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 130, column: 13 },
            ...AutoMovieMotionHumanHostage.held(escort("b", "hostageHold")),
          }),
        standing("a"),
      ],
      promises: [{ type: "refuse", axis: "of", value: "hostageHold" }],
    },
    {
      name: "grappling-hostage-yield-without-disarm",
      location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 139, column: 7 },
      performers: FACING_PAIR,
      get props() {
        return [armedKnife(need(knife, "Yielding a weapon needs a knife model declaration with a grip site."))];
      },
      composition: [
        AutoMovieMotionHumanChain.subject("b")
          .play({
            id: "yieldWeapon",
            location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 148, column: 13 },
            ...AutoMovieMotionHumanHostage.yieldWeapon(DISARM),
          }),
        standing("a"),
      ],
      promises: [{ type: "refuse", axis: "of", value: "disarm" }],
    },
    {
      name: "grappling-hostage-disarm-unstaged-knife",
      location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 157, column: 7 },
      performers: FACING_PAIR,
      composition: [
        AutoMovieMotionHumanChain.subject("a")
          .play({
            id: "disarm",
            location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 163, column: 13 },
            ...AutoMovieMotionHumanHostage.disarm(DISARM),
          }),
        standing(),
      ],
      promises: [{ type: "refuse", axis: "prop", value: "knife" }],
    },
  ];
}

/** The missing partner and missing occurrence cases use the same roles. */
function escort(performer: string, action: string): AutoMovieMotionHumanHostage.IHold {
  return {
    holder: { performer: "a", action },
    hostage: { performer, action: "held" },
  };
}

/** The defender takes the knife from the armed actor's right hand. */
const DISARM: AutoMovieMotionHumanHostage.IDisarm = {
  defender: { performer: "a", action: "disarm" },
  armed: { performer: "b", action: "yieldWeapon" },
  weapon: "knife", handle: "grip", hand: "right", armedHand: "right", outcome: "taken",
};

/** A folding knife held at its grip in `b`'s right hand. */
function armedKnife(
  subject: IAutoMovieModelDeclaration,
): NonNullable<IMotionFeatureCase["props"]>[number] {
  return {
    ...AutoMovieMotionHumanObject.prop({
      id: "knife",
      location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 196, column: 7 },
      subject,
      frame: { position: { x: 0, y: 1, z: 0.25 }, rotation: IDENTITY },
      fixed: false,
    }),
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
    location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 228, column: 5 },
    performers: BEHIND_PAIR,
    composition: [
      AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "hold",
          location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 234, column: 11 },
          ...AutoMovieMotionHumanHostage.hold(escort("b", "hold")),
        }),
      AutoMovieMotionHumanChain.subject("b").play({
        id: "held",
        location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 239, column: 11 },
        ...AutoMovieMotionHumanHostage.held(escort("b", "hold")),
      }),
    ],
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
function hostageDisarmed(knife?: IAutoMovieModelDeclaration): IMotionFeatureCase {
  const at = (subject: string, action: string, event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject,
    event,
    action,
  });
  const end: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };
  return {
    name: "grappling-hostage-disarm",
    location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 266, column: 5 },
    performers: FACING_PAIR,
    get props() {
      return [armedKnife(need(knife, "Disarming needs a knife model declaration with a grip site."))];
    },
    composition: [
      AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "disarm",
          location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 275, column: 11 },
          ...AutoMovieMotionHumanHostage.disarm(DISARM),
        }),
      AutoMovieMotionHumanChain.subject("b").play({
        id: "yieldWeapon",
        location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 280, column: 11 },
        ...AutoMovieMotionHumanHostage.yieldWeapon(DISARM),
      }),
    ],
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
  const roles = AutoMovieMotionHumanSocial.grappling({
    first: { performer: "a", action: "grapple" },
    second: { performer: "b", action: "grapple" },
    kind: "seoiNage", outcome: "complete",
  });
  return {
    name: "grappling-stage-seoi-nage",
    location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 331, column: 5 },
    performers: [
      { subject: "a", body: "m-average", at: { x: -0.5, y: 0, z: 0 } },
      { subject: "b", body: "m-average", at: { x: 0.5, y: 0, z: 0 } },
    ],
    composition: AutoMovieMotionHumanChain.together(
      roles.map((role, index) => ({
        chain: AutoMovieMotionHumanChain.subject(index === 0 ? "a" : "b"),
        playing: {
          id: "grapple",
          location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 341, column: 11 },
          ...role,
        },
      })),
    ),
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
    location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 363, column: 5 },
    performers: FACING_PAIR,
    composition: [
      AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "restrain",
          location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 369, column: 11 },
          ...AutoMovieMotionHumanGrappling.restrain({ partner: "b", grip: "collarSleeve" }),
        }),
      standing(),
    ],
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
    location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 402, column: 5 },
    performers: FACING_PAIR,
    composition: [
      AutoMovieMotionHumanChain.subject("a")
        .play({
          id: name,
          location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 408, column: 11 },
          ...template({
            target: { type: "site", entity: "b", site: region },
            side: "right",
          }),
        }),
      standing(),
    ],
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
    id: "stand",
    location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 432, column: 5 },
    ...AutoMovieMotionHumanEveryday.stand({ hold: 8 }),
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
  hold: number,
): IMotionFeatureCase["composition"] {
  return [
    AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "stand",
        location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 459, column: 9 },
        ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
      })
      .play({
        id: "clinch",
        location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 464, column: 9 },
        ...AutoMovieMotionHumanGrappling.clinch({
          partner: "b", hold,
          holds: [
            { kind: "bear", effector: { type: "hand", side: "left", surface: "palm" }, on: { type: "site", entity: "b", site: "nape" } },
            { kind: "bear", effector: { type: "hand", side: "right", surface: "palm" }, on: { type: "site", entity: "b", site: "nape" } },
          ],
        }),
      }),
    AutoMovieMotionHumanChain.subject("b").play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/grapplingFeatures.ts", line: 475, column: 9 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 8 }),
    }),
  ];
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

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
