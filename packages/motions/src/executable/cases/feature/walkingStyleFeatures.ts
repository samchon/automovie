import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPlay,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanCarriage } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanCarriage";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanGait as Gait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import { gaitPromises } from "../internal/gaitPromises";
import { HAND_BREADTHS, HANDS } from "../internal/bodyLengths";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import {
  actingApart, actingAt, actingDuring, actingEvent, actingMeets, actingOrder, actingPast, actingRises, actingShows,
} from "./actingCase";

const SIDES = ["left", "right"] as const;

/**
 * Every styled walk brings the walker to the point they were sent to at the speed of its
 * pace, a foot always on the floor unless it is a run, and shows, on the way, what tells its
 * style from a plain walk.
 */
export function walkingStyleFeatures(): readonly IMotionFeatureCase[] {
  return [
    styled("tiptoe", Gait.tiptoe({ ...Gait.TIPTOE, to: NEAR }), NEAR, [
      ...walks("slow"), ...heelsClear(), actingShows("eyeWideLeft", "carried", 0.2),
    ]),
    styled("stroll", Gait.stroll({ ...Gait.STROLL, to: NEAR }), NEAR, [
      ...walks("slow"),
      // The look to the left comes first and the one to the right after it.
      turns("head", CARRIED, onTheWay(0.25), 5), turns("head", onTheWay(0.25), onTheWay(0.75), -5),
    ]),
    ...strollHands(),
    styled("hurry", Gait.hurry({ ...Gait.HURRY, to: NEAR }), NEAR, [
      ...walks("fast"), ...elbowsBent(35), actingShows("mouthPressLeft", "carried", 0.2),
    ]),
    styled("trudge", Gait.trudge({ ...Gait.TRUDGE, to: NEAR }), NEAR, [
      ...walks("slow"), bows("chest", 7), bows("head", 4), ...solesLow(0.55),
    ]),
    styled("swagger", Gait.swagger({ ...Gait.SWAGGER, to: NEAR }), NEAR, [
      ...walks("normal"), bows("chest", -3), bows("head", -2.5), actingShows("mouthSmileRight", "carried", 0.25),
      // The arms swing clear of the ribs.
      actingPast("palmLeft", "left", "hipLeft", CARRY, { minimum: 0.25, per: HAND_BREADTHS }), actingPast("palmRight", "right", "hipRight", CARRY, { minimum: 0.25, per: HAND_BREADTHS }),
    ]),
    styled("timid", Gait.timidWalk({ ...Gait.TIMID, to: NEAR }), NEAR, [
      actingOrder("carried", "dartLeft", "dartLeftHeld", "dartRight", "dartRightHeld", "carriedEnd"),
      ...walks("slow"), bows("chest", 4),
      // Half ahead and half aside, first to the left and then to the right.
      ...looks({ x: 1, y: 0, z: 1 }, actingDuring("dartLeftHeld", "dartLeftLeave")),
      ...looks({ x: -1, y: 0, z: 1 }, actingDuring("dartRightHeld", "dartRightLeave")),
      actingShows("browInnerUpLeft", "carried", 0.4),
    ]),
    styled("sneak-crouched", Gait.sneak({ ...Gait.SNEAKS.crouchCreep, to: NEAR }), NEAR, [
      ...walks("slow"), ...heelsClear(), actingRises("hipLeft", "start", "carried", { maximum: -0.7, per: HAND_BREADTHS }),
      ...SIDES.map((side) => actingPast(sided("palm", side), "ahead", "sternum", CARRY, { minimum: 0.6, per: HAND_BREADTHS })),
    ]),
    styled("sneak-along-wall", Gait.sneak({
      ...Gait.SNEAKS.wallHug, to: ASIDE, face: 0, facing: { type: "yaw", yaw: 0 },
    }), ASIDE, [
      ...walks("slow", { x: 1, y: 0, z: 0 }), ...heelsClear(),
      // The back stays to the wall: the chest looks away from it while the feet go sideways.
      actingPast("sternum", "ahead", "upperBack", CARRY, { minimum: 1.15, per: HAND_BREADTHS }),
      actingPast("palmLeft", "left", "hipLeft", CARRY, { minimum: 0.6, per: HAND_BREADTHS }), actingPast("palmRight", "right", "hipRight", CARRY, { minimum: 0.6, per: HAND_BREADTHS }),
    ]),
    styled("power-walk", Gait.powerWalk({ ...Gait.POWER_WALK, to: NEAR }), NEAR, [...walks("fast"), ...elbowsBent(65)]),
    styled("panicked-run", Gait.panickedRun({ ...Gait.PANIC, to: FAR }), FAR, [
      actingOrder("carried", "lookBack", "lookBackHeld", "lookBackLeave", "carriedEnd"),
      gaitPromises.leavesFloor(), gaitPromises.cruises({ along: AHEAD }, gaitPromises.SPEED.run, 0.6),
      // Over the left shoulder, at what is behind.
      ...looks({ x: 5, y: 0, z: -3 }, actingDuring("lookBackHeld", "lookBackLeave")),
      actingShows("eyeWideLeft", "lookBackHeld", 0.6),
    ]),
    styled("angry-march", Gait.angryMarch({ ...Gait.ANGRY, to: NEAR }), NEAR, [
      ...walks("fast"), actingShows("browDownLeft", "carried", 0.6),
      ...SIDES.map((side) => actingApart(sided("middleTip", side), sided("palm", side), CARRY, { maximum: 0.55, per: HAND_BREADTHS })),
    ]),
    styled("parade-march", Gait.formalParadeMarch({ ...Gait.PARADE, to: NEAR }), NEAR, [
      ...walks("normal"),
      ...SIDES.map((side): IMotionFeaturePromise => ({
        type: "bend", bone: LOWER_ARM[side], axis: "flexion", maximum: 15, during: CARRY,
      })),
      // At each landing one straight arm is far ahead and the other far behind.
      actingApart("palmLeft", "palmRight", actingAt("footfall2", "footfall3", "footfall4"), { minimum: 3.1, per: HANDS }),
    ]),
    styled("exhausted", Gait.exhaustedStumble({ ...Gait.EXHAUSTED, to: NEAR }), NEAR, [
      actingOrder("carried", "stumble", "stumbleHeld", "stumbleLeave", "stumbleEnd", "carriedEnd"),
      gaitPromises.keepsFloor(), ...solesLow(0.65), bows("chest", 10), bends("spine", "flexion", "stumble", "stumbleHeld", 7),
      actingShows("jawOpen", "stumbleHeld", 0.2),
    ]),
    styled("intoxicated", Gait.intoxicatedStagger({ ...Gait.DRUNK, to: NEAR }), NEAR, [
      gaitPromises.keepsFloor(), actingShows("eyeDroopLeft", "carried", 0.4), ...elbowsBent(12),
      // Two sways, each to the right and then to the left, turn an eighth of the way in and again a quarter later.
      bends("spine", "abduction", onTheWay(0.125), onTheWay(0.375), -7),
    ]),
    ...limps(),
    ...([["both", ["left", "right"]], ["left", ["left"]], ["none", []]] as const).map(([label, support]) =>
      styled(`lumbar-${label}`, Gait.lumbarSupportWalk({ ...Gait.LUMBAR, to: NEAR, support }), NEAR, [
        ...walks("slow"), bows("spine", -5), ...waddles(),
        ...support.map((side) => actingMeets(sided("palm", side), sided("kidney", side), CARRY)),
      ])),
    styled("elderly", Gait.elderlyWalk({ ...Gait.ELDERLY.walk, to: NEAR }), NEAR, [
      ...walks("slow"), bows("chest", 9), ...looks(AHEAD, CARRY),
    ]),
    styled("elderly-shuffle", Gait.elderlyWalk({ ...Gait.ELDERLY.cautiousShuffle, to: NEAR }), NEAR, [
      ...walks("slow"), bows("chest", 9), ...looks(AHEAD, CARRY), ...solesLow(0.44),
    ]),
    styled("joyful-bounce", Gait.joyfulSkip({ ...Gait.JOYFUL.bouncyWalk, to: NEAR }), NEAR, [
      ...walks("normal"), actingShows("mouthSmileLeft", "carried", 0.3), bows("chest", -2),
      // The hips go up and down once in each of two steps, as far as the style declares.
      {
        type: "swings", point: { type: "joint", bone: "hips" }, along: { x: 0, y: 1, z: 0 }, count: 2,
        least: 2 * Gait.JOYFUL.bouncyWalk.gait.bob.amplitude - Tolerance.FILM_SITE,
        during: actingDuring("footfall2", "footfall4"),
      },
    ]),
    {
      ...walking("joyful-skip", Gait.joyfulSkip({ ...Gait.JOYFUL.skip, path: [NEAR], seconds: 3 })),
      promises: [
        actingOrder("carried", "carriedEnd"), actingShows("mouthSmileLeft", "carried", 0.4),
        { type: "last", from: actingEvent("start"), to: actingEvent("end"), minimum: 3, maximum: 3 },
        reaches(NEAR, "end"),
      ],
    },
    styled("runway", Gait.runwayStrut({ ...Gait.RUNWAY, to: NEAR }), NEAR, [
      ...walks("normal"),
      // Each foot comes down on the line the hips go along, and not beside it.
      ...(["footfall3", "footfall4"] as const).map((landing): IMotionFeaturePromise => ({
        type: "past", point: { type: "region", region: "heelLeft" }, of: { type: "region", region: "heelRight" },
        along: { x: 1, y: 0, z: 0 }, minimum: -0.55, maximum: 0.55, per: HAND_BREADTHS, during: actingAt(landing),
      })),
      actingShows("mouthSmileRight", "carried", 0.25),
    ]),
    styled("retreat", Gait.cautiousRetreatWalk({
      ...Gait.RETREAT, to: BACK, face: 0, facing: { type: "toward", toward: THREAT },
      watched: { type: "world", transform: { position: THREAT_EYES, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    }), BACK, [
      ...walks("slow", { x: 0, y: 0, z: -1 }),
      ...EYES.map((bone): IMotionFeaturePromise => ({
        type: "aim", bone, at: { type: "world", point: THREAT_EYES }, during: CARRY, maximum: Tolerance.FILM_SITE_ATTITUDE,
      })),
      ...SIDES.map((side) => actingPast(sided("palm", side), "ahead", "sternum", CARRY, { minimum: 1.15, per: HAND_BREADTHS })),
      { type: "aim", bone: "chest", at: { type: "world", point: { ...THREAT, y: 1.3 } }, during: CARRY, maximum: 25 },
    ]),
    nervousPacing(),
    thoughtfulPacing(),
  ];
}

/**
 * The toes stand 14 degrees out, and the trunk leans 4 degrees over one leg and then over the other.
 *
 * The ball lies 0.67 of the foot's length ahead of the heel, so it lies 0.15 of it out from the heel,
 * and 0.08 in the 7 degrees of a common stance. The neck is half a metre over the hips and goes 3.5 cm to each side.
 */
function waddles(): readonly IMotionFeaturePromise[] {
  const middle = (from: string, to: string): IMotionFeatureCase.IShare =>
    ({ type: "share", from: actingEvent(from), to: actingEvent(to), share: 0.5 });
  const lean = { point: { type: "joint", bone: "neck" }, on: { type: "joint", bone: "hips" } } as const;
  return [
    ...SIDES.map((side): IMotionFeaturePromise => ({
      type: "past", point: { type: "socket", socket: sided("ball", side) }, of: { type: "socket", socket: sided("heel", side) },
      along: { x: side === "left" ? 1 : -1, y: 0, z: 0 }, minimum: 0.105, per: { measures: ["footLength"] }, during: actingAt("footfall3", "footfall4"),
    })),
    {
      type: "scatter", what: "the trunk leans over one leg and then over the other", minimum: 0.02,
      of: { type: "places", places: [middle("footfall2", "footfall3"), middle("footfall3", "footfall4")].map((at) => ({ ...lean, at })) },
    },
  ];
}

/** Each way to keep the hands through a stroll holds them there from `carried` to `carriedEnd`. */
function strollHands(): readonly IMotionFeatureCase[] {
  const { HANDS: ways } = AutoMovieMotionHumanCarriage;
  const rows = [
    ["pockets", ways.pockets, SIDES.map((side) => actingMeets(sided("palm", side), sided("pocketFront", side), CARRY))],
    ["behind-back", ways.behindBack, [
      actingMeets("handBackLeft", "lowerBack", CARRY), actingMeets("handBackRight", "palmLeft", CARRY),
    ]],
    ["clasped", ways.claspedFront, [
      actingApart("palmLeft", "palmRight", CARRY, { maximum: 1.3, per: HAND_BREADTHS }), actingPast("palmLeft", "ahead", "abdomen", CARRY),
      actingPast("palmRight", "below", "sternum", CARRY, { minimum: 1.15, per: HAND_BREADTHS }),
    ]],
    ["crossed", ways.crossed, [
      actingMeets("palmLeft", "upperArmRight", CARRY), actingMeets("palmRight", "upperArmLeft", CARRY),
    ]],
    ["hips", ways.hips, SIDES.map((side) => actingMeets(sided("palm", side), sided("hip", side), CARRY))],
  ] as const;
  return rows.map(([label, hands, promises]) => styled(
    `stroll-${label}`,
    Gait.stroll({ ...Gait.STROLL, to: NEAR, carriage: { ...Gait.STROLL.carriage, hands } }),
    NEAR,
    promises,
  ));
}

/** Each injury on each side. */
function limps(): readonly IMotionFeatureCase[] {
  return SIDES.flatMap((injured) => (["ankle", "knee", "hip", "ribs"] as const).map((where) => {
    const promises: Record<typeof where, readonly IMotionFeaturePromise[]> = {
      ankle: [],
      // The injured knee stays straight and the other one folds as its foot swings.
      knee: [{ type: "bend", bone: LOWER_LEG[injured], axis: "flexion", maximum: 15, during: CARRY }],
      hip: [actingMeets(sided("palm", injured), sided("hip", injured), CARRY)],
      ribs: [actingMeets(sided("palm", injured), sided("ribs", injured), CARRY), bows("chest", 5)],
    };
    return styled(`limp-${where}-${injured}`, Gait.limp({ ...Gait.INJURIES[where], to: NEAR, injured }), NEAR, [
      ...walks("slow"),
      actingOrder("carried", "wince", "winceHeld", "winceLeave", "carriedEnd"),
      actingShows("eyeSquintLeft", "winceHeld", 0.6),
      ...promises[where],
    ]);
  }));
}

/** Four lengths of the floor, each with its own sign of worry, back to where they began. */
function nervousPacing(): IMotionFeatureCase {
  const [one, two, three, four] = [1, 2, 3, 4].map((k) => onLength(k));
  return {
    ...pacing("nervous", Gait.paceNervously({ ...Gait.NERVOUS_PACING, ends: ENDS })),
    promises: [
      { type: "order", instants: [one!("checkWatchHeld"), one!("end"), two!("carried"), three!("touchFaceHeld"), four!("sighHeld")] },
      { type: "apart", a: { type: "region", region: "wristLeft" }, b: { type: "region", region: "sternum" }, maximum: 4.4, per: HAND_BREADTHS,
        during: { type: "at", instants: [one!("checkWatchHeld")] } },
      // The eyes read the watch they raised.
      ...EYES.map((bone): IMotionFeaturePromise => ({
        type: "aim", bone, at: { type: "region", region: "wristLeft" }, maximum: Tolerance.FILM_SITE_ATTITUDE,
        during: { type: "between", from: one!("checkWatchHeld"), to: one!("checkWatchLeave") },
      })),
      { type: "apart", a: { type: "region", region: "palmLeft" }, b: { type: "region", region: "palmRight" }, maximum: 1.3, per: HAND_BREADTHS,
        during: { type: "at", instants: [two!("carried")] } },
      { type: "meet", a: { type: "region", region: "indexPadRight" }, b: { type: "region", region: "cheekRight" },
        during: { type: "between", from: three!("touchFaceHeld"), to: three!("touchFaceLeave") } },
      { type: "bend", bone: "leftShoulder", axis: "abduction", since: four!("sigh"), minimum: 2.5,
        during: { type: "at", instants: [four!("sighHeld")] } },
      stands(FLOOR_END, one!("end")), stands(HOME, two!("end")), stands(FLOOR_END, three!("end")), stands(HOME, four!("end")),
      { type: "end", base: "standing" },
    ],
  };
}

/** Out with the hands behind the back, a stand, and back with a finger at the chin. */
function thoughtfulPacing(): IMotionFeatureCase {
  // The stand after the first length is the second play.
  const [out, stood, back] = [1, 2, 3].map((k) => onLength(k));
  return {
    ...pacing("thoughtful", Gait.paceInThought({ ...Gait.THOUGHTFUL_PACING, ends: ENDS })),
    promises: [
      { type: "meet", a: { type: "region", region: "handBackLeft" }, b: { type: "region", region: "lowerBack" },
        during: { type: "between", from: out!("carried"), to: out!("carriedEnd") } },
      { type: "last", from: stood!("start"), to: stood!("end"),
        minimum: Gait.THOUGHTFUL_PACING.pause, maximum: Gait.THOUGHTFUL_PACING.pause },
      { type: "meet", a: { type: "region", region: "indexPadRight" }, b: { type: "region", region: "chin" },
        during: { type: "between", from: back!("carried"), to: back!("carriedEnd") } },
      stands(FLOOR_END, out!("end")), stands(HOME, back!("end")),
      { type: "end", base: "standing" },
    ],
  };
}

/** A walk of one person who starts at the origin facing +Z. */
function walking(
  label: string,
  play: IAutoMovieMotionHumanPlay,
): Omit<IMotionFeatureCase, "promises"> {
  return {
    name: `walking-style-${label}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "act", location: here(), ...play,
    }),
  };
}

/** A walk that arrives where it was sent, after its carriage was reached and left. */
function styled(
  label: string,
  play: IAutoMovieMotionHumanPlay,
  to: IAutoMovieVector3,
  promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    ...walking(label, play),
    promises: [
      actingOrder("carried", "carriedEnd"), reaches(to, "arrive"), ...promises, { type: "end", base: "standing" },
    ],
  };
}

function reaches(to: IAutoMovieVector3, event: string): IMotionFeaturePromise {
  return stands(to, actingEvent(event));
}

/** The hips stand over a point of the floor. */
function stands(to: IAutoMovieVector3, instant: IMotionFeatureCase.Instant): IMotionFeaturePromise {
  return {
    type: "meet", a: { type: "joint", bone: "hips" }, b: { type: "world", point: to }, on: "floor", within: 0.02,
    during: { type: "at", instants: [instant] },
  };
}

/** Plays one after another, named by their place in the list. */
function pacing(label: string, plays: readonly IAutoMovieMotionHumanPlay[]): Omit<IMotionFeatureCase, "promises"> {
  let composition: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("a");
  for (const [i, play] of plays.entries())
    composition = composition.play({ id: `length${i + 1}`, location: here(), ...play });
  return {
    name: `walking-style-pacing-${label}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    composition,
  };
}

function onLength(k: number): (event: string) => IMotionFeatureCase.IEvent {
  return (event) => ({ type: "event", subject: "a", action: `length${k}`, event });
}

/** From `carried` to `carriedEnd`. */
const CARRY: IMotionFeatureCase.IBetween = actingDuring("carried", "carriedEnd");
const CARRIED = "carried";

/** A share of the way through the carriage. */
function onTheWay(share: number): IMotionFeatureCase.IShare {
  return { type: "share", from: CARRY.from, to: CARRY.to, share };
}

/** A joint has turned at least these degrees from one instant to another, the other way when negative. */
function bends(
  bone: AutoMovieHumanoidBone,
  axis: IMotionFeaturePromise.IBend["axis"],
  since: string | IMotionFeatureCase.IShare,
  at: string | IMotionFeatureCase.IShare,
  degrees: number,
): IMotionFeaturePromise {
  const [from, to] = [since, at].map((instant) => typeof instant === "string" ? actingEvent(instant) : instant);
  return {
    type: "bend", bone, axis, since: from!, during: { type: "at", instants: [to!] },
    ...(degrees < 0 ? { maximum: degrees } : { minimum: degrees }),
  };
}

/** Bent forward by the time the carriage is reached, backward when negative: at least half of what the style asks. */
function bows(bone: AutoMovieHumanoidBone, degrees: number): IMotionFeaturePromise {
  return bends(bone, "flexion", "start", CARRIED, degrees);
}

/** Turned to the left, to the right when negative: at least half of what the style asks. */
function turns(
  bone: AutoMovieHumanoidBone,
  since: string | IMotionFeatureCase.IShare,
  at: string | IMotionFeatureCase.IShare,
  degrees: number,
): IMotionFeaturePromise {
  return bends(bone, "twist", since, at, degrees);
}

/** One foot stays down, and the body goes at the speed of the named pace. */
function walks(pace: "slow" | "normal" | "fast", along: IAutoMovieVector3 = AHEAD): readonly IMotionFeaturePromise[] {
  return [gaitPromises.keepsFloor(), gaitPromises.cruises({ along }, gaitPromises.SPEED[pace], 1)];
}

/** Both eyes look this way across the floor, level: at a point a kilometre away at their own height. */
function looks(way: IAutoMovieVector3, during: IMotionFeatureCase.Span): readonly IMotionFeaturePromise[] {
  const far: number = 1000 / Math.hypot(way.x, way.z);
  return EYES.map((bone) => ({
    type: "aim", bone, at: { type: "world", point: { x: way.x * far, y: 1.6, z: way.z * far } }, during, maximum: 10,
  }));
}

/** Neither heel comes down to the floor. */
function heelsClear(): readonly IMotionFeaturePromise[] {
  return SIDES.map((side) => ({
    type: "past", point: { type: "region", region: sided("heel", side) }, of: { type: "world", point: { x: 0, y: 0, z: 0 } },
    along: { x: 0, y: 1, z: 0 }, minimum: 0.25, per: HAND_BREADTHS, during: CARRY,
  }));
}

/** The soles of both feet stay within so many breadths of the hand of the floor. */
function solesLow(breadths: number): readonly IMotionFeaturePromise[] {
  return SIDES.map((side) => ({
    type: "past", point: { type: "region", region: sided("sole", side) }, of: { type: "world", point: { x: 0, y: 0, z: 0 } },
    along: { x: 0, y: 1, z: 0 }, maximum: breadths, per: HAND_BREADTHS, during: CARRY,
  }));
}

/** Both elbows stay bent by at least these degrees. */
function elbowsBent(degrees: number): IMotionFeaturePromise[] {
  return SIDES.map((side) => ({
    type: "bend", bone: LOWER_ARM[side], axis: "flexion", minimum: degrees, during: CARRY,
  }));
}

const LOWER_ARM = { left: "leftLowerArm", right: "rightLowerArm" } as const satisfies Record<string, AutoMovieHumanoidBone>;
const LOWER_LEG = { left: "leftLowerLeg", right: "rightLowerLeg" } as const satisfies Record<string, AutoMovieHumanoidBone>;

const EYES = ["leftEye", "rightEye"] as const satisfies readonly AutoMovieHumanoidBone[];

const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** The floor points the walks go to, in world metres. */
const HOME: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const NEAR: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
const FAR: IAutoMovieVector3 = { x: 0, y: 0, z: 10 };
const ASIDE: IAutoMovieVector3 = { x: 2.5, y: 0, z: 0 };
const BACK: IAutoMovieVector3 = { x: 0, y: 0, z: -2.5 };

/** What the retreating walker faces. */
const THREAT: IAutoMovieVector3 = { x: 0, y: 0, z: 3 };

/** What the retreating walker watches: the eyes of somebody who stands there. */
const THREAT_EYES: IAutoMovieVector3 = { ...THREAT, y: 1.5 };

/** The floor paced up and down. */
const FLOOR_END: IAutoMovieVector3 = { x: 0, y: 0, z: 3 };
const ENDS = [{ at: FLOOR_END, face: 180 }, { at: HOME, face: 0 }] as const;
