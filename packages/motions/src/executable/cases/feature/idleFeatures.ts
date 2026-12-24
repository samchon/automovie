import { AutoMovieArchetypePillow, AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanIdle as Idle } from "../../../templates/everyday/tasks/AutoMovieMotionHumanIdle";
import { AutoMovieMotionHumanSeatedTransitions } from "../../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { AutoMovieMotionHumanFloor } from "../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import {
  actingApart, actingAt, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder, actingPast, actingRises,
  actingShows,
} from "./actingCase";

const { at, fixture, inHand, siteOf, world } = socialActCase;

const LOCATION = here();

const SIDES = ["left", "right"] as const;

/** From the bearing reached to the bearing left. */
const HELD: IMotionFeatureCase.IBetween = actingDuring("carried", "carriedEnd");

/**
 * Every way to pass the time keeps the supports it promises and shows, within its hold,
 * what tells it from every other.
 */
export function idleFeatures(): readonly IMotionFeatureCase[] {
  return [...onFeet(), yielding(), ...shivering(), ...onSeat(), ...leaning(), ...lying(), ...lounging()];
}

/** The nine moods on the feet, six seconds each. */
function onFeet(): readonly IMotionFeatureCase[] {
  const promises: Record<keyof typeof Idle.STANDING, readonly IMotionFeaturePromise[]> = {
    neutral: [],
    listening: [
      goes("sternum", AHEAD, "start", "carried", 0.01), actingShows("browInnerUp", "carried", 0.15),
      bends("head", "flexion", "nod", "nodHeld", 3), bends("head", "flexion", "nodAgain", "nodAgainHeld", 3),
    ],
    waiting: [
      actingOrder("carried", "shiftHeld", "watchHeld", "carriedEnd"),
      goes("hipLeft", LEFT, "shift", "shiftHeld", 0.015),
      actingPast("wristLeft", "above", "hipLeft", actingDuring("watchHeld", "watchLeave"), 0.05),
      bends("head", "flexion", "watch", "watchHeld", 5),
    ],
    nervous: [
      actingApart("palmLeft", "palmRight", actingAt("carried"), { maximum: 0.12 }),
      actingShows("browInnerUpLeft", "carried", 0.4),
      bends("head", "twist", "dartLeft", "dartLeftHeld", 8), bends("head", "twist", "dartRight", "dartRightHeld", -8),
      // At 105 a minute the thumb beats nine times in the 5.2 seconds, so the first beat is at its far end after an eighteenth of the way.
      bends("rightThumbProximal", "flexion", "carried", { type: "share", from: HELD.from, to: HELD.to, share: 1 / 18 }, 7),
    ],
    bored: [
      goes("hipLeft", LEFT, "start", "carried", 0.02), actingShows("eyeDroopLeft", "carried", 0.35),
      bends("head", "twist", "wander", "wanderHeld", -7),
      bends("leftShoulder", "abduction", "sigh", "sighHeld", 2),
    ],
    confident: [bends("chest", "flexion", "start", "carried", -3), bends("leftShoulder", "flexion", "start", "carried", -4)],
    exhausted: [
      bends("chest", "flexion", "start", "carried", 8), bends("head", "flexion", "start", "carried", 4),
      actingShows("jawOpen", "carried", 0.25),
      ...heaves(2),
    ],
    cold: [
      actingMeets("palmLeft", "upperArmRight", HELD), actingMeets("palmRight", "upperArmLeft", HELD),
      bends("leftShoulder", "abduction", "start", "carried", 6), trembles("shiver", 0.7),
    ],
    alert: [
      actingRises("hipLeft", "start", "carried", { maximum: -0.01 }),
      ...SIDES.map((side) => actingPast(sided("palm", side), "ahead", "sternum", HELD, 0.05)),
      bends("head", "twist", "scanLeft", "scanLeftHeld", 11), bends("head", "twist", "scanRight", "scanRightHeld", -11),
    ],
  };
  return [
    ...(Object.keys(promises) as (keyof typeof promises)[]).map((mood) => scene({
      name: `idle-standing-${mood}`,
      play: Idle.standing({ ...Idle.STANDING[mood], hold: 6 }),
      layers: Idle.LAYERS[mood],
      promises: [...PLANTED, ...promises[mood], { type: "end", base: "standing" }],
    })),
    // Twice as long, the breath goes on at the same pace.
    scene({
      name: "idle-standing-exhausted-long",
      play: Idle.standing({ ...Idle.STANDING.exhausted, hold: 12 }),
      layers: Idle.LAYERS.exhausted,
      promises: [...PLANTED, ...heaves(5)],
    }),
  ];
}

/** The shoulders go up and come down again so many times while the bearing lasts. */
function heaves(count: number): readonly IMotionFeaturePromise[] {
  const share = (turn: number): IMotionFeatureCase.IShare => ({ type: "share", from: HELD.from, to: HELD.to, share: turn / count });
  return Array.from({ length: count }, (_, i) => i).flatMap((i): readonly IMotionFeaturePromise[] => [
    bends("leftShoulder", "abduction", "carried", share(i + 0.5), 2),
    {
      type: "bend", bone: "leftShoulder", axis: "abduction", since: HELD.from, maximum: 1,
      during: { type: "at", instants: [share(i + 1)] },
    },
  ]);
}

/** An arm that points while the body waits takes only itself out of the wait. */
function yielding(): IMotionFeatureCase {
  const point = (event: string): IMotionFeatureCase.IEvent => ({ type: "event", subject: "a", action: "point", event });
  return {
    name: "idle-standing-overlaid",
    location: LOCATION,
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a", LOCATION).play({
      id: "act", ...Idle.standing({ ...Idle.STANDING.bored, hold: 6 }),
    }).over({
      id: "point",
      ...AutoMovieMotionHumanEveryday.pointAt({ side: "right", target: world(0, 1.4, 5), approach: 0.8, recovery: 0.8 }),
    }),
    promises: [
      ...PLANTED,
      {
        type: "past", point: { type: "region", region: "indexTipRight" }, of: { type: "region", region: "sternum" }, along: AHEAD,
        minimum: 0.3, during: { type: "at", instants: [{ type: "share", from: point("start"), to: point("end"), share: 0.5 }] },
      },
      actingShows("eyeDroopLeft", "carriedEnd", 0.35),
    ],
  };
}

function shivering(): readonly IMotionFeatureCase[] {
  const promises: Record<keyof typeof Idle.COLD, readonly IMotionFeaturePromise[]> = {
    chilly: [
      ...SIDES.map((side) => actingMeets(sided("palm", side), sided("pocketFront", side), HELD)), trembles("shiver", 0.4),
    ],
    shivering: [
      actingMeets("palmLeft", "upperArmRight", HELD), trembles("shiver", 0.7), trembles("shiverAgain", 0.7),
    ],
    freezing: [
      trembles("shiver", 0.9), trembles("shiverAgain", 0.9),
      actingMeets("palmLeft", "upperArmRight", actingAt("carried", "rubHeld", "rubLeave", "carriedEnd")),
      // Three rubs: each palm is at the elbow after a sixth of the way.
      {
        type: "meet", a: { type: "region", region: "palmLeft" }, b: { type: "region", region: "elbowRight" },
        during: { type: "at", instants: [{ type: "share", from: actingEvent("rubHeld"), to: actingEvent("rubLeave"), share: 1 / 6 }] },
      },
    ],
  };
  return [
    ...(Object.keys(promises) as (keyof typeof promises)[]).map((severity) => scene({
      name: `idle-cold-${severity}`,
      play: Idle.coldShiver({ ...Idle.COLD[severity], hold: 6 }),
      layers: Idle.LAYERS.cold,
      promises: [
        ...PLANTED, actingShows("eyeSquintLeft", "carried", 0.4), bends("chest", "flexion", "start", "carried", 3),
        ...promises[severity],
      ],
    })),
    // Twice as long in the cold: the fits and the rub come round again.
    scene({
      name: "idle-cold-long",
      play: Idle.coldShiver({ ...Idle.COLD.freezing, hold: 12, rounds: 2 }),
      layers: Idle.LAYERS.cold,
      promises: [
        ...PLANTED, actingOrder("carried", "shiverHeld", "rubHeld", "shiverAgainHeld", "shiver2Held", "rub2Held", "shiverAgain2Held", "carriedEnd"),
        ...["shiver", "shiverAgain", "shiver2", "shiverAgain2"].map((fit) => trembles(fit, 0.9)),
      ],
    }),
  ];
}

/** The moods on a dining chair, and a slouch into an armchair. */
function onSeat(): readonly IMotionFeatureCase[] {
  const promises: Record<keyof typeof Idle.SEATED, readonly IMotionFeaturePromise[]> = {
    neutral: THIGHS,
    attentive: [
      ...THIGHS, goes("sternum", AHEAD, "start", "carried", 0.05), bends("head", "flexion", "nod", "nodHeld", 3),
    ],
    nervous: [
      actingApart("palmLeft", "palmRight", actingAt("carried"), { maximum: 0.12 }),
      // At 215 a minute the heel bounces eighteen times in the five seconds, so it is up after a thirty-sixth of the way, and the other one never.
      {
        type: "travel", measure: "height", point: { type: "region", region: "heelRight" }, minimum: 0.01,
        from: HELD.from, to: { type: "share", from: HELD.from, to: HELD.to, share: 1 / 36 },
      },
      still("soleLeft"),
    ],
    bored: [actingMeets("palmRight", "chin", HELD), actingShows("eyeDroopLeft", "carried", 0.35)],
    formal: [
      actingApart("palmLeft", "palmRight", HELD, { maximum: 0.12 }), bends("chest", "flexion", "start", "carried", -2),
    ],
    exhausted: [...THIGHS, bends("head", "flexion", "start", "carried", 5), actingShows("jawOpen", "carried", 0.25)],
  };
  return [
    ...(Object.keys(promises) as (keyof typeof promises)[]).map((mood) => scene({
      name: `idle-seated-${mood}`,
      ...sat("dining"),
      play: Idle.seated({ ...Idle.SEATED[mood], hold: 6 }),
      layers: Idle.LAYERS[mood === "formal" ? "confident" : mood === "attentive" ? "listening" : mood],
      promises: [...promises[mood], { type: "end", base: "seated" }],
    })),
    scene({
      name: "idle-seated-slouch",
      ...sat("armchair"),
      play: Idle.seated({
        settle: 0.9, release: 0.8, hold: 5,
        bearing: {
          posture: { pitch: -20, joints: {} }, feet: Idle.LEGS.crossed,
          against: [{ effector: { type: "back" }, on: siteOf("chair", "back") }],
        },
      }),
      promises: [
        actingOrder("lounging", "leaving"),
        { type: "contact", part: "back", with: "chair", open: true, during: actingDuring("lounging", "leaving") },
        goes("soleLeft", AHEAD, "start", "lounging", 0.1),
        // The right foot lies on the left one's other side.
        actingPast("soleRight", "left", "soleLeft", actingDuring("lounging", "leaving"), 0.05),
        { type: "end", base: "seated" },
      ],
    }),
  ];
}

/** Each kind of lean, with the feet where they stood. */
function leaning(): readonly IMotionFeatureCase[] {
  const { backAgainstWall, leftShoulder, forearms } = Idle.LEANING;
  const window = actingDuring("lounging", "leaving");
  const lean = { settle: 0.9, release: 0.9, hold: 5 } as const;
  return [
    scene({
      name: "idle-leaning-back",
      play: Idle.leaning({
        ...lean, hands: backAgainstWall.hands,
        bearing: { posture: backAgainstWall.posture, against: [{ effector: { type: "back" }, on: world(0, 1.25, -0.25, 90, X) }] },
      }),
      promises: [
        ...PLANTED, { type: "contact", part: "back", open: true, during: window }, actingMeets("palmLeft", "upperArmRight", window),
        { type: "end", base: "standing" },
      ],
    }),
    scene({
      name: "idle-leaning-foot-on-wall",
      play: Idle.leaning({
        ...lean, hands: backAgainstWall.hands,
        bearing: {
          posture: backAgainstWall.posture, against: [{ effector: { type: "back" }, on: world(0, 1.25, -0.25, 90, X) }],
          feet: { right: { on: world(-0.1, 0.42, -0.25, 90, X), lift: 0.02 } },
        },
      }),
      promises: [
        still("soleLeft"), actingRises("soleRight", "start", "lounging", { minimum: 0.35 }),
        { type: "contact", part: "back", open: true, during: window },
        { type: "contact", part: "rightFoot", open: true, during: window }, { type: "end", base: "standing" },
      ],
    }),
    scene({
      name: "idle-leaning-shoulder",
      play: Idle.leaning({
        ...lean, hands: leftShoulder.hands,
        bearing: {
          posture: leftShoulder.posture,
          against: [{ effector: { type: "region", region: "upperArmLeft" }, on: world(0.4, 1.3, 0, 90, { x: 0, y: 0, z: 1 }) }],
        },
      }),
      promises: [
        ...PLANTED, { type: "contact", part: "leftUpperArm", open: true, during: window },
        goes("sternum", LEFT, "start", "lounging", 0.05), actingMeets("palmRight", "pocketFrontRight", window),
      ],
    }),
    scene({
      name: "idle-leaning-forearms",
      play: Idle.leaning({
        ...lean, hands: forearms.hands,
        bearing: {
          posture: forearms.posture,
          against: SIDES.map((side) => ({
            effector: { type: "forearm", side }, on: world(side === "left" ? 0.18 : -0.18, 1.02, 0.4),
          })),
        },
      }),
      promises: [
        ...PLANTED, goes("sternum", AHEAD, "start", "lounging", 0.1),
        { type: "contact", part: "leftLowerArm", open: true, during: window },
        { type: "contact", part: "rightLowerArm", open: true, during: window },
      ],
    }),
  ];
}

/** Each state of somebody who lay down on the back before. */
function lying(): readonly IMotionFeatureCase[] {
  const promises: Record<keyof typeof Idle.LYING, readonly IMotionFeaturePromise[]> = {
    asleep: [
      actingShows("eyeBlinkLeft", "carried", 0.99), actingShows("eyeBlinkLeft", "carriedEnd", 0.99),
      bends("head", "twist", "stir", "stirHeld", 5),
    ],
    awakeCalm: [actingShows("mouthSmileLeft", "carried", 0.15)],
    awakeRestless: [
      bends("head", "twist", "turnLeft", "turnLeftHeld", 9), bends("head", "twist", "turnRight", "turnRightHeld", -9),
      bends("leftShoulder", "abduction", "sigh", "sighHeld", 2),
    ],
    lounging: [
      ...SIDES.map((side) => actingApart(sided("palm", side), "headBack", HELD, { maximum: 0.12 })),
      actingRises("heelLeft", "start", "carried", { minimum: 0.03 }),
      actingPast("heelLeft", "right", "kneeLeft", HELD),
    ],
  };
  return (Object.keys(promises) as (keyof typeof promises)[]).map((state) => scene({
    name: `idle-lying-${state}`,
    before: [AutoMovieMotionHumanFloor.lieDown({
      from: "standing", kind: "supine", side: "right", lead: "right", kneel: 1.2, stage: 1.2, hold: 0.5,
    })],
    play: Idle.lying({ ...Idle.LYING[state], hold: 6 }),
    ...(state === "asleep" ? { layers: Idle.LAYERS.asleep } : {}),
    promises: [actingOrder("carried", "carriedEnd"), ...promises[state], { type: "end", base: "lying" }],
  }));
}

function lounging(): readonly IMotionFeatureCase[] {
  const window = actingDuring("lounging", "leaving");
  const comfort = { settle: 0.9, release: 0.8, hold: 5 } as const;
  /** A place on the sofa's seat beside the body, for a foot drawn up. */
  const beside = (x: number): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: siteOf("chair", "seat"), axes: "heading", x: { metres: x }, z: { metres: 0.1 },
  });
  return [
    ...(["stretched", "crossed"] as const).map((legs) => scene({
      name: `idle-sofa-sprawl-${legs}`,
      ...sat("sofa"),
      play: Idle.sofaLoungeSprawl({
        ...comfort, seat: "chair", arm: "left", posture: { pitch: -24, joints: {} }, legs: Idle.LEGS[legs],
      }),
      promises: [
        { type: "contact", part: "back", with: "chair", open: true, during: window },
        {
          type: "meet", a: { type: "region", region: "palmLeft" }, b: { type: "site", prop: "chair", site: "backTopDrape" },
          during: window,
        },
        goes("soleLeft", AHEAD, "start", "lounging", 0.1),
        legs === "crossed"
          ? actingPast("soleRight", "left", "soleLeft", window, 0.05)
          : actingPast("soleLeft", "left", "soleRight", window, 0.05),
        { type: "end", base: "seated" },
      ],
    })),
    scene({
      name: "idle-curl-up-with-pillow",
      ...sat("sofa"),
      props: [
        ...sat("sofa").props,
        inHand("pillow", AutoMovieArchetypePillow.create({
          location: LOCATION, kind: "throwCushion", ...AutoMovieArchetypePillow.REFERENCE.throwCushion,
        }), "left", "leftCornerGrip"),
      ],
      play: Idle.curlUpWithPillow({
        ...comfort,
        bearing: {
          posture: { pitch: -8, joints: {} },
          feet: { left: { on: beside(0.45), lift: 0.05 }, right: { on: beside(0.32), lift: 0.05 } },
        },
        pillow: {
          prop: "pillow", lead: "left",
          pose: at(0, 0.12, 0), against: { site: "centerHug", target: { type: "site", site: "sternum" } },
          support: { side: "right", site: "rightCornerGrip", freedom: { type: "fixed" } },
        },
      }),
      promises: [
        actingRises("soleLeft", "start", "lounging", { minimum: 0.2 }), actingRises("soleRight", "start", "lounging", { minimum: 0.2 }),
        {
          type: "meet", a: { type: "site", prop: "pillow", site: "centerHug" }, b: { type: "region", region: "sternum" },
          during: window,
        },
        { type: "custody", subject: "a", prop: "pillow", during: actingAt("end") },
      ],
    }),
    ...([undefined, "left"] as const).map((chin) => scene({
      name: `idle-floor-hug-knees${chin === undefined ? "" : "-chin"}`,
      before: [AutoMovieMotionHumanFloor.sitOnFloor({ side: "right", lead: "right", kneel: 1.2, stage: 1.2, hold: 0.5 })],
      play: Idle.floorHugKnees({
        ...comfort, bearing: { posture: { pitch: 14, joints: {} }, feet: Idle.LEGS.drawnUp }, ...(chin === undefined ? {} : { chin }),
      }),
      promises: [
        actingRises("kneeLeft", "start", "lounging", { minimum: 0.2 }),
        actingMeets("palmLeft", "shinRight", window), actingMeets("palmRight", "shinLeft", window),
        ...(chin === undefined ? [] : [actingMeets("chin", "kneeLeft", window)]),
        { type: "end", base: "seated" },
      ],
    })),
    scene({
      name: "idle-office-chair-swivel",
      ...sat("office"),
      play: Idle.officeChairSwivelLean({ ...Idle.SWIVEL.idle, chair: "chair", hold: 6 }),
      promises: [
        actingOrder("carried", "leftHeld", "leftEnd", "rightHeld", "rightEnd", "carriedEnd"),
        // The back stands behind the axis: it goes right as the sitter turns left.
        chairBackGoes("left", "leftHeld", { x: -1, y: 0, z: 0 }), chairBackGoes("right", "rightHeld", LEFT),
        goes("sternum", { x: 0, y: 0, z: -1 }, "start", "carried", 0.02),
        ...SIDES.map((side) => actingApart(sided("palm", side), "headBack", HELD, { maximum: 0.12 })),
        { type: "end", base: "seated" },
      ],
    }),
    scene({
      name: "idle-office-chair-to-visitor",
      ...sat("office"),
      play: Idle.officeChairSwivelLean({
        settle: 0.4, release: 0.4, hold: 3, chair: "chair",
        turns: [{ name: "visitor", after: { minimum: 0.1, maximum: 0.2 }, rise: 0.8, hold: 0.5, fall: 0.2, degrees: 35, settled: 35 }],
      }),
      promises: [
        chairBackGoes("visitor", "visitorHeld", { x: -1, y: 0, z: 0 }),
        actingPast("sternum", "left", "upperBack", actingAt("visitorHeld", "end"), 0.05),
      ],
    }),
  ];
}

/** The top of the chair's back goes this way between two instants. */
function chairBackGoes(from: string, to: string, along: { x: number; y: number; z: number }): IMotionFeaturePromise {
  return {
    type: "travel", point: { type: "site", prop: "chair", site: "back" }, along,
    from: actingEvent(from), to: actingEvent(to), minimum: 0.04,
  };
}

const X = { x: 1, y: 0, z: 0 } as const;
const LEFT = X;
const AHEAD = { x: 0, y: 0, z: 1 } as const;

const THIGHS: readonly IMotionFeaturePromise[] =
  SIDES.map((side) => actingMeets(sided("palm", side), sided("thighFront", side), HELD));

/** A sole that never slides. */
function still(sole: "soleLeft" | "soleRight"): IMotionFeaturePromise {
  return actingMoves(sole, "start", "end", { maximum: 0.002 });
}

const PLANTED: readonly IMotionFeaturePromise[] = [still("soleLeft"), still("soleRight")];

/** A place on the performer goes at least these metres along a direction of the world. */
function goes(
  region: AutoMovieHumanoidRegion,
  along: { x: number; y: number; z: number },
  from: string,
  to: string,
  minimum: number,
): IMotionFeaturePromise {
  return { type: "travel", point: { type: "region", region }, along, from: actingEvent(from), to: actingEvent(to), minimum };
}

/** A joint turns at least these degrees between two instants, the other way when negative: about half of what is authored. */
function bends(
  bone: AutoMovieHumanoidBone,
  axis: IMotionFeaturePromise.IBend["axis"],
  since: string,
  to: string | IMotionFeatureCase.IShare,
  degrees: number,
): IMotionFeaturePromise {
  return {
    type: "bend", bone, axis, since: actingEvent(since),
    during: { type: "at", instants: [typeof to === "string" ? actingEvent(to) : to] },
    ...(degrees < 0 ? { maximum: degrees } : { minimum: degrees }),
  };
}

/** The chest is at the far end of the first of nine tremors after an eighteenth of the fit, and back after a ninth. */
function trembles(fit: string, degrees: number): IMotionFeaturePromise {
  const share = (k: number): IMotionFeatureCase.IShare =>
    ({ type: "share", from: actingEvent(`${fit}Held`), to: actingEvent(`${fit}Leave`), share: k });
  return {
    type: "bend", bone: "chest", axis: "flexion", since: share(1 / 9), minimum: degrees,
    during: { type: "at", instants: [share(1 / 18), share(1 / 6)] },
  };
}

type SeatKind = "dining" | "armchair" | "sofa" | "office";

/** Somebody who sat down on a seat before the act. */
function sat(kind: SeatKind): Pick<IScene, "before"> & Required<Pick<IScene, "props">> {
  // The front edge stands at the heels.
  const frame = at(0, 0, -0.3);
  const subject = kind === "sofa"
    ? AutoMovieArchetypeSeat.create({
        location: LOCATION, kind, places: 2, mass: 20, seatDepth: 0.55, backHeight: 0.4, armHeight: 0.25,
      }, 1)
    : AutoMovieArchetypeSeat.create({
        location: LOCATION, kind, mass: 15, ...(kind === "dining" ? {} : { seatWidth: 0.48 }),
      }, 1);
  return {
    props: [fixture("chair", subject, frame)],
    before: [AutoMovieMotionHumanSeatedTransitions.sit({
      seat: { carrier: "chair", point: "seat" }, descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.5,
    })],
  };
}

interface IScene {
  name: string;
  play: IAutoMovieMotionHumanPlay;
  promises: readonly IMotionFeaturePromise[];
  before?: readonly IAutoMovieMotionHumanPlay[];
  props?: NonNullable<IMotionFeatureCase["props"]>;
  layers?: IMotionFeatureCase.IPerformer["layers"];
}

/** One performer plays the act after whatever brought them there. */
function scene(props: IScene): IMotionFeatureCase {
  const { name, play, promises, before = [], layers } = props;
  let chain: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("a", LOCATION);
  for (const [i, opening] of before.entries()) chain = chain.play({ id: `before${i + 1}`, ...opening });
  return {
    name, location: LOCATION, promises,
    performers: [{ subject: "a", body: "m-average", ...(layers === undefined ? {} : { layers }) }],
    ...(props.props === undefined ? {} : { props: props.props }),
    composition: chain.play({ id: "act", ...play }),
  };
}
