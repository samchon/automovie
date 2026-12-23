import { AutoMovieArchetypeSword } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  AutoMovieHumanSide,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGrappling } from "../../../templates/interaction/grappling/AutoMovieMotionHumanGrappling";
import { AutoMovieMotionHumanHostage } from "../../../templates/interaction/grappling/AutoMovieMotionHumanHostage";
import { AutoMovieMotionHumanReaction as Reaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import { AutoMovieMotionHumanSocial } from "../../../templates/interaction/social/AutoMovieMotionHumanSocial";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { pairCase } from "./pairCase";

const { at, during, spot } = pairCase;

type Timing = Pick<AutoMovieMotionHumanGrappling.IClinch, "approach" | "hold" | "withdraw">;

interface IGrapplingStage {
  knife?: IAutoMovieModelDeclaration;
  clinchTiming?: Pick<Timing, "approach" | "withdraw">;
  restrain?: Omit<AutoMovieMotionHumanGrappling.IClinch, "partner">;
  grabTiming?: Timing;
  hairPull?: Timing & Pick<AutoMovieMotionHumanGrappling.IHairPulled, "draw">;
  headlockTiming?: Timing;
  hostageHold?: Timing & Pick<AutoMovieMotionHumanHostage.IHold, "route" | "holds" | "follows">;
  disarm?: Timing & Pick<AutoMovieMotionHumanHostage.IDisarm, "wrist" | "forearm">;
}

/**
 * One person takes another within reach, stays on them while they give way or resist, and
 * lets go. Every hold is judged from the second it closes to the second it opens.
 */
export function grapplingFeatures(stage: IGrapplingStage = {}): readonly IMotionFeatureCase[] {
  return [
    ...clinched(stage.clinchTiming ?? DEFAULT_CLINCH_TIMING),
    restrained(stage.restrain ?? DEFAULT_RESTRAIN),
    grabbed(stage.grabTiming ?? DEFAULT_GRAB_TIMING),
    ...hairPulled(stage.hairPull ?? DEFAULT_HAIR_PULL),
    ...(["right", "left"] as const).map((side) => headlocked(side, stage.headlockTiming ?? DEFAULT_HEADLOCK_TIMING)),
    thrown(), shoved(),
    ...hostageHeld(stage),
    hostageDisarmed(stage.knife, stage.disarm),
    hostageDisarmed(stage.knife, stage.disarm, "denied"),
    ...hostageRefused(stage),
  ];
}

/**
 * Both palms lie on the partner's nape for the seconds the author gives, and stay on it when
 * the partner pulls away or when the performer sinks under them.
 */
function clinched(timing: Pick<Timing, "approach" | "withdraw">): readonly IMotionFeatureCase[] {
  const plum = (hold: number, under?: AutoMovieMotionHumanGrappling.IClinch["under"]) =>
    AutoMovieMotionHumanGrappling.clinch({
      ...timing, partner: "b", hold, holds: [bears("left", "nape"), bears("right", "nape")],
      ...(under === undefined ? {} : { under }),
    });
  const nape = [...rests("palmLeft", "nape"), ...rests("palmRight", "nape")];
  return [
    pairCase("grappling-clinch-plum", CLOSE, plum(2), [...gripped(2), ...nape]),
    // The hold is the author's: a longer one lasts as long.
    pairCase("grappling-clinch-plum-held-longer", CLOSE, plum(3.5), [...gripped(3.5), ...nape]),
    pairCase("grappling-clinch-plum-pulled-back", CLOSE, plum(2), [
      ...gripped(2), ...nape,
      {
        type: "travel", point: spot("b", "nape"), from: at("a", "ready"), to: at("b", "stroke"),
        along: { x: 0, y: 0, z: 1 }, minimum: SITE,
      },
    ], Reaction.leanBack({ rise: 1.2, hold: 0.4, recover: 0.6, lean: 8, shift: 0 })),
    pairCase("grappling-clinch-plum-from-below", CLOSE, plum(2, { depth: UNDER, pitch: 5 }), [
      ...gripped(2), ...nape,
      {
        type: "travel", point: { type: "joint", subject: "a", bone: "hips" }, measure: "height",
        from: at("a", "start"), to: at("a", "ready"), minimum: -UNDER - SITE, maximum: -UNDER + SITE,
      },
    ]),
  ];
}

/** A restraint keeps both palms on the partner's shoulders while they lean away. */
function restrained(spec: NonNullable<IGrapplingStage["restrain"]>): IMotionFeatureCase {
  return pairCase("grappling-restrain", CLOSE, AutoMovieMotionHumanGrappling.restrain({ ...spec, partner: "b" }), [
    ...gripped(spec.hold), ...rests("palmLeft", "shoulderRight"), ...rests("palmRight", "shoulderLeft"),
  ], Reaction.leanBack({ rise: 1.2, hold: 0.8, recover: 0.8, lean: 6, shift: 0 }));
}

/** One hand closes on the partner's shoulder and holds it, then lets go. */
function grabbed(timing: Timing): IMotionFeatureCase {
  return pairCase("grappling-grab", CLOSE, AutoMovieMotionHumanGrappling.grab({
    ...timing, target: on("shoulderLeft"), side: "right",
  }), [...gripped(timing.hold), ...rests("palmRight", "shoulderLeft")]);
}

/**
 * The hand closes in the hair and stays there while the head is drawn: down and to the front
 * by the crown, or back by the back of the head from behind.
 */
function hairPulled(timing: NonNullable<IGrapplingStage["hairPull"]>): readonly IMotionFeatureCase[] {
  const pull = (
    name: string, site: "crown" | "headBack", side: AutoMovieHumanSide, way: { ahead: number; up: number },
  ): IMotionFeatureCase => {
    const behind: boolean = site === "headBack";
    return pairCase(name, { ...CLOSE, ...(behind ? { turned: true } : {}) }, AutoMovieMotionHumanGrappling.hairPull({
      approach: timing.approach, hold: timing.hold, withdraw: timing.withdraw, target: on(site), side,
    }), [
      ...gripped(timing.hold),
      ...rests(side === "left" ? "palmLeft" : "palmRight", site),
      {
        type: "travel", point: spot("b", site), from: at("b", "ready"), to: at("b", "drawn"), along: { x: 0, y: 0, z: -1 },
        minimum: Math.abs(way.ahead) - SITE,
      },
      {
        type: "travel", point: spot("b", site), from: at("b", "ready"), to: at("b", "drawn"), measure: "height",
        maximum: way.up + SITE,
      },
      // The fingers are in the hair, not flat over it.
      {
        type: "bend", subject: "a", bone: side === "left" ? "leftMiddleIntermediate" : "rightMiddleIntermediate",
        axis: "flexion", since: at("a", "start"), during: { type: "at", instants: [at("a", "ready")] },
        minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
      },
    ], AutoMovieMotionHumanGrappling.hairPulled({
      ...timing, point: behind ? "back" : "crown",
      to: {
        type: "proportional", of: { type: "site", site }, axes: "heading",
        y: { metres: way.up }, z: { metres: way.ahead },
      },
    }));
  };
  return [
    pull("grappling-hairPull", "crown", "right", { ahead: 0.12, up: -0.04 }),
    pull("grappling-hairPull-from-behind-left", "headBack", "left", { ahead: -0.08, up: -0.03 }),
    // A hand that goes on by itself after it has closed: a tuft pulled out, straight up.
    pairCase("grappling-hairPull-torn", CLOSE, AutoMovieMotionHumanGrappling.hairPull({
      approach: timing.approach, hold: timing.hold, withdraw: timing.withdraw, target: on("crown"), side: "right",
      pull: {
        type: "goal", start: "relax",
        goal: {
          effector: { type: "hand", side: "right", surface: "palm" }, align: "contact", track: "live",
          target: { type: "proportional", of: on("crown"), axes: "heading", y: { metres: TORN } },
        },
      },
    }), [
      { type: "meet", a: spot("a", "palmRight"), b: spot("b", "crown"), during: { type: "at", instants: [at("a", "ready")] } },
      {
        type: "apart", a: spot("a", "palmRight"), b: spot("b", "crown"), during: { type: "at", instants: [at("a", "relax")] },
        minimum: TORN - SITE, maximum: TORN + SITE,
      },
    ]),
  ];
}

/**
 * From behind, one forearm lies across the throat and the other palm on the back of the head,
 * also while the partner gives ahead.
 */
function headlocked(side: AutoMovieHumanSide, timing: Timing): IMotionFeatureCase {
  return pairCase(`grappling-headlock-from-behind${side === "right" ? "" : "-left"}`, { ...CLOSE, turned: true },
    AutoMovieMotionHumanGrappling.headlock({ ...timing, partner: "b", side, neck: "throat", backOfHead: "headBack" }), [
      ...gripped(timing.hold),
      ...rests(side === "left" ? "forearmLeft" : "forearmRight", "throat"),
      ...rests(side === "left" ? "palmRight" : "palmLeft", "headBack"),
    ], Reaction.grabbed({ rise: 1, hold: 0.6, recover: 0.8, lean: 5, shift: 0 }));
}

/**
 * Each hostage action refuses a partner, an anchor or a weapon the scene does
 * not stage, on the parameter that names it.
 */
function hostageRefused(stage: IGrapplingStage): IMotionFeatureCase[] {
  return [
    {
      name: "grappling-hostage-hold-without-hostage",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "hold",
          location: here(),
          ...AutoMovieMotionHumanHostage.hold(escort("c", "hold", stage.hostageHold)),
        });
      },
      promises: [{ type: "refuse", axis: "partner", value: "c" }],
    },
    {
      name: "grappling-hostage-held-without-hold",
      location: here(),
      performers: BEHIND_PAIR,
      get composition() {
        return [
          AutoMovieMotionHumanChain.subject("b")
            .play({
              id: "held",
              location: here(),
              ...AutoMovieMotionHumanHostage.held(escort("b", "hostageHold", stage.hostageHold)),
            }),
          standing("a"),
        ];
      },
      promises: [{ type: "refuse", axis: "of", value: "hostageHold" }],
    },
    {
      name: "grappling-hostage-yield-without-disarm",
      location: here(),
      performers: FACING_PAIR,
      get props() {
        return [armedKnife(stage.knife ?? defaultKnife())];
      },
      get composition() {
        return [
          AutoMovieMotionHumanChain.subject("b")
            .play({
              id: "yieldWeapon",
              location: here(),
              ...AutoMovieMotionHumanHostage.yieldWeapon(disarm(stage.disarm)),
            }),
          standing("a"),
        ];
      },
      promises: [{ type: "refuse", axis: "of", value: "disarm" }],
    },
    {
      name: "grappling-hostage-disarm-unstaged-knife",
      location: here(),
      performers: FACING_PAIR,
      get composition() {
        const armedDisarm = disarm(stage.disarm);
        return [
          AutoMovieMotionHumanChain.subject("a")
            .play({
              id: "disarm",
              location: here(),
              ...AutoMovieMotionHumanHostage.disarm(armedDisarm),
            }),
          AutoMovieMotionHumanChain.subject("b").play({
            id: "yieldWeapon",
            location: here(),
            ...AutoMovieMotionHumanHostage.yieldWeapon(armedDisarm),
          }),
        ];
      },
      promises: [{ type: "refuse", axis: "prop", value: "knife" }],
    },
  ];
}

/** The missing partner and missing occurrence cases use the same roles. */
function escort(
  performer: string,
  action: string,
  spec?: IGrapplingStage["hostageHold"],
): AutoMovieMotionHumanHostage.IHold {
  return {
    ...(spec ?? DEFAULT_HOSTAGE_HOLD),
    holder: { performer: "a", action },
    hostage: { performer, action: "held" },
  };
}

/** The defender takes the knife from the armed actor's right hand, or tries to with the left. */
function disarm(
  spec?: IGrapplingStage["disarm"], outcome: AutoMovieMotionHumanHostage.IDisarm["outcome"] = "taken",
): AutoMovieMotionHumanHostage.IDisarm {
  return {
    ...(spec ?? DEFAULT_DISARM),
    defender: { performer: "a", action: "disarm" },
    armed: { performer: "b", action: "yieldWeapon" },
    weapon: "knife", handle: "grip", hand: outcome === "taken" ? "right" : "left", armedHand: "right", outcome,
  };
}

/** A folding knife held at its grip in the right hand, of `b` unless another holds it. */
function armedKnife(
  subject: IAutoMovieModelDeclaration, holder: "a" | "b" = "b",
): NonNullable<IMotionFeatureCase["props"]>[number] {
  return {
    ...AutoMovieMotionHumanObject.prop({
      id: "knife",
      location: here(),
      subject,
      frame: { position: { x: 0, y: 1, z: 0.25 }, rotation: IDENTITY },
      fixed: false,
    }),
    held: { subject: holder, side: "right", site: "grip" },
  };
}

/**
 * The two roles of a staged shoulder throw: on one accent the thrower has turned the back to
 * the partner, and the partner has gone down by the stated depth.
 */
function thrown(): IMotionFeatureCase {
  const [first, second] = AutoMovieMotionHumanSocial.grappling({
    approach: 0.5, hold: 0.8, withdraw: 0.5,
    blocking: {
      initiator: { blocking: { type: "turn", degrees: 90 } },
      responder: { blocking: { type: "dip", depth: THROWN, pitch: 25 } },
    },
    first: { performer: "a", action: "act" }, second: { performer: "b", action: "act" },
  });
  const accent = (subject: "a" | "b"): IMotionFeatureCase.IAt => ({ type: "at", instants: [at(subject, "accent")] });
  return pairCase("grappling-stage-seoi-nage", { shares: { upperArm: 2, forearm: 2 } }, first, [
    { type: "order", instants: [at("a", "accent"), at("a", "settled")] },
    { type: "order", instants: [at("b", "accent"), at("b", "settled")] },
    same(at("a", "accent"), at("b", "accent")),
    // A quarter turn to the left brings the right shoulder ahead of the left one.
    {
      type: "past", as: "share", along: { x: 0, y: 0, z: 1 }, during: accent("a"),
      point: { type: "joint", subject: "a", bone: "rightUpperArm" }, of: { type: "joint", subject: "a", bone: "leftUpperArm" },
      minimum: Math.cos(AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE * Math.PI / 180),
    },
    {
      type: "travel", point: { type: "joint", subject: "b", bone: "hips" }, measure: "height",
      from: at("b", "start"), to: at("b", "accent"), minimum: -THROWN - SITE, maximum: -THROWN + SITE,
    },
    {
      type: "past", point: { type: "joint", subject: "b", bone: "neck" }, of: { type: "joint", subject: "b", bone: "hips" },
      along: { x: 0, y: 0, z: -1 }, during: accent("b"), minimum: SITE,
    },
  ], second);
}

/** A cue with a hand: the palm is on the partner's shoulder for the accent, as the trunk goes down behind it. */
function shoved(): IMotionFeatureCase {
  return pairCase("grappling-stage-cue-contact", CLOSE, AutoMovieMotionHumanGrappling.grapple({
    approach: 0.5, hold: 0.8, withdraw: 0.5, blocking: { type: "dip", depth: UNDER, pitch: 10 },
    contact: { side: "right", target: on("shoulderLeft") },
    role: "initiator", participants: [
      { performer: "a", action: "act", role: "initiator" }, { performer: "b", action: "act", role: "responder" },
    ],
  }), [
    { type: "meet", a: spot("a", "palmRight"), b: spot("b", "shoulderLeft"), during: during("accent", "release") },
    {
      type: "travel", point: { type: "joint", subject: "a", bone: "hips" }, measure: "height",
      from: at("a", "start"), to: at("a", "accent"), minimum: -UNDER - SITE, maximum: -UNDER + SITE,
    },
  ], AutoMovieMotionHumanGrappling.grapple({
    approach: 0.5, hold: 0.8, withdraw: 0.5, blocking: { type: "denied" },
    role: "responder", participants: [
      { performer: "a", action: "act", role: "initiator" }, { performer: "b", action: "act", role: "responder" },
    ],
  }));
}

/**
 * A holder behind the hostage walks them along the route: the palm stays on the shoulder, the
 * hostage goes as far as the holder, and both are held and loosed on the same seconds. A blade
 * in the other hand keeps its point where it was set beside the hostage.
 */
function hostageHeld(stage: IGrapplingStage): readonly IMotionFeatureCase[] {
  const spec = stage.hostageHold ?? DEFAULT_HOSTAGE_HOLD;
  const walk = (name: string, weapon?: AutoMovieMotionHumanHostage.IHold["weapon"]): IMotionFeatureCase => {
    const hold: AutoMovieMotionHumanHostage.IHold = {
      ...spec, ...(weapon === undefined ? {} : { weapon }),
      holder: { performer: "a", action: "act" }, hostage: { performer: "b", action: "act" },
    };
    const goes = (subject: "a" | "b"): IMotionFeaturePromise => ({
      type: "travel", point: { type: "root", subject }, from: at("a", "held"), to: FILM_END,
      along: { x: 0, y: 0, z: 1 }, minimum: WAY - SITE, maximum: WAY + SITE,
    });
    return pairCase(name, { ...CLOSE, turned: true }, AutoMovieMotionHumanHostage.hold(hold), [
      { type: "order", instants: [at("a", "held"), at("a", "loosed")] },
      same(at("a", "held"), at("b", "held")),
      same(at("a", "loosed"), at("b", "loosed")),
      { type: "meet", a: spot("a", "palmLeft"), b: spot("b", "shoulderLeft"), during: during("held", "loosed") },
      goes("a"), goes("b"),
      ...(weapon === undefined ? [] : [{
        type: "apart", a: { type: "site", prop: weapon.prop, site: weapon.point }, b: spot("b", "shoulderRight"),
        during: during("held", "loosed"), minimum: BLADE_OFF - SITE, maximum: BLADE_OFF + SITE,
      } satisfies IMotionFeaturePromise]),
    ], AutoMovieMotionHumanHostage.held(hold));
  };
  return [
    walk("grappling-hostage-hold"),
    {
      ...walk("grappling-hostage-hold-blade", {
        prop: "knife", point: "point", side: "right",
        target: { type: "proportional", of: on("shoulderRight"), axes: "heading", y: { metres: BLADE_OFF } },
      }),
      props: [armedKnife(stage.knife ?? defaultKnife(), "a")],
    },
  ];
}

/**
 * A defender takes the knife from the armed partner's right hand: the
 * defender's hand holds it at the end of the film and the partner's no longer
 * does. Denied, the knife stays where it was.
 */
function hostageDisarmed(
  knife?: IAutoMovieModelDeclaration,
  spec?: IGrapplingStage["disarm"],
  outcome: AutoMovieMotionHumanHostage.IDisarm["outcome"] = "taken",
): IMotionFeatureCase {
  const taken: boolean = outcome === "taken";
  const of = (subject: string, action: string, event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject,
    event,
    action,
  });
  return {
    name: `grappling-hostage-disarm${taken ? "" : "-denied"}`,
    location: here(),
    performers: FACING_PAIR,
    get props() {
      return [armedKnife(knife ?? defaultKnife())];
    },
    get composition() {
      const armedDisarm = disarm(spec, outcome);
      return [
        AutoMovieMotionHumanChain.subject("a")
          .play({
            id: "disarm",
            location: here(),
            ...AutoMovieMotionHumanHostage.disarm(armedDisarm),
          }),
        AutoMovieMotionHumanChain.subject("b").play({
          id: "yieldWeapon",
          location: here(),
          ...AutoMovieMotionHumanHostage.yieldWeapon(armedDisarm),
        }),
      ];
    },
    promises: [
      { type: "order", instants: [of("a", "disarm", "gripped"), of("a", "disarm", outcome)] },
      {
        type: "order",
        instants: [of("b", "yieldWeapon", "gripped"), of("b", "yieldWeapon", taken ? "released" : "denied")],
      },
      // The hand that will take the weapon has the wrist first.
      {
        type: "meet", a: { type: "socket", subject: "a", socket: taken ? "gripRight" : "gripLeft" }, b: spot("b", "wristRight"),
        during: { type: "at", instants: [of("a", "disarm", "gripped")] },
      },
      {
        type: "contact",
        subject: "a",
        part: taken ? "rightHand" : "leftHand",
        kind: "grip",
        with: "knife",
        open: taken,
        during: { type: "at", instants: [FILM_END] },
      },
      {
        type: "contact",
        subject: "b",
        part: "rightHand",
        kind: "grip",
        with: "knife",
        open: !taken,
        during: { type: "at", instants: [FILM_END] },
      },
    ],
  };
}

/** The partner stands still throughout. */
function standing(subject: string = "b"): ReturnType<typeof AutoMovieMotionHumanChain.subject> {
  return AutoMovieMotionHumanChain.subject(subject).play({
    id: "stand",
    location: here(),
    ...AutoMovieMotionHumanEveryday.stand({ hold: 8 }),
  });
}

/** The hold has closed at `ready` and opens at `relax`, `hold` seconds on. */
function gripped(hold: number): readonly IMotionFeaturePromise[] {
  return [
    { type: "order", instants: [at("a", "ready"), at("a", "relax")] },
    { type: "last", from: at("a", "ready"), to: at("a", "relax"), minimum: hold - ROUNDING, maximum: hold + ROUNDING },
  ];
}

/** A place on the performer lies on the partner's for as long as the hold lasts. */
function rests(part: AutoMovieHumanoidRegion, region: AutoMovieHumanoidRegion): readonly IMotionFeaturePromise[] {
  return [{ type: "meet", a: spot("a", part), b: spot("b", region), during: during("ready", "relax") }];
}

/** Two instants of the two performers fall together. */
function same(from: IMotionFeatureCase.IEvent, to: IMotionFeatureCase.IEvent): IMotionFeaturePromise {
  const slack: number = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT;
  return { type: "last", from, to, minimum: -slack, maximum: slack };
}

/** A palm laid on a place of the partner. */
function bears(side: AutoMovieHumanSide, site: AutoMovieHumanoidRegion): IAutoMovieMotionHumanMeeting.ILinkHold {
  return { kind: "bear", effector: { type: "hand", side, surface: "palm" }, on: on(site) };
}

function on(site: AutoMovieHumanoidRegion): IAutoMovieMotionFrameTargetSite {
  return { type: "site", entity: "b", site };
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const FILM_END: IMotionFeatureCase.IFilm = { type: "film", bound: "end" };

/** Metres a displayed place may lie from where it was asked. */
const SITE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

/** Near enough for both hands on the neck with bent arms. */
const CLOSE: pairCase.IApart = { shares: { upperArm: 1, forearm: 0.65 } };

/** Metres the hips sink under the partner's guard and in a throw, and metres the hostage is walked. */
const UNDER = 0.12;
const THROWN = 0.2;
const WAY = 0.4;

/** Metres a hand goes on over the crown. */
const TORN = 0.1;

/** Metres the point of the blade stays over the shoulder. */
const BLADE_OFF = 0.1;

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

const DEFAULT_CLINCH_TIMING: Pick<Timing, "approach" | "withdraw"> = {
  approach: 0.45,
  withdraw: 0.45,
};

const DEFAULT_GRAB_TIMING: Timing = {
  approach: 0.45,
  hold: 0.8,
  withdraw: 0.45,
};

const DEFAULT_HEADLOCK_TIMING: Timing = {
  approach: 0.5,
  hold: 2,
  withdraw: 0.5,
};

const DEFAULT_HAIR_PULL: NonNullable<IGrapplingStage["hairPull"]> = {
  approach: 0.45, hold: 1.2, withdraw: 0.45, draw: 0.5,
};

const DEFAULT_RESTRAIN: NonNullable<IGrapplingStage["restrain"]> = {
  approach: 0.45,
  hold: 3,
  withdraw: 0.45,
  holds: [bears("left", "shoulderRight"), bears("right", "shoulderLeft")],
};

const DEFAULT_HOSTAGE_HOLD: NonNullable<IGrapplingStage["hostageHold"]> = {
  approach: 0.5,
  hold: 1.5,
  withdraw: 0.5,
  route: { target: { type: "world", transform: { position: { x: 0, y: 0, z: WAY }, rotation: IDENTITY } } },
  holds: [
    { kind: "bear", effector: { type: "hand", side: "left", surface: "palm" }, on: { type: "site", entity: "b", site: "shoulderLeft" } },
  ],
  follows: [
    { kind: "bear", effector: { type: "hand", side: "left", surface: "palm" }, on: { type: "site", entity: "a", site: "shoulderLeft" } },
  ],
};

const DEFAULT_DISARM: NonNullable<IGrapplingStage["disarm"]> = {
  approach: 0.45,
  hold: 0.6,
  withdraw: 0.45,
  wrist: "wristRight",
  forearm: "forearmRight",
};

function defaultKnife(): IAutoMovieModelDeclaration {
  return AutoMovieArchetypeSword.create({
    location: here(),
    kind: "knife",
    id: "knife",
    bladeLength: 0.14,
    bladeWidth: 0.025,
    hiltLength: 0.11,
    balance: 0.04,
    mass: 0.22,
  });
}
