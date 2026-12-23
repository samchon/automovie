import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanMartialArt } from "../../../templates/activity/sport/AutoMovieMotionHumanMartialArt";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * The martial forms from quiet standing, each by its name alone: the stances stand where
 * their art puts the feet, the punches follow each other with the other fist drawn back,
 * the pushes flow, the resets turn or shift the guard, the ginga steps behind and the
 * shiko stamps down from a high leg. Two forms are staged by the author's own postures.
 */
export function martialArtFeatures(): readonly IMotionFeatureCase[] {
  return [
    horseStance(),
    chokuZuki("martial-choku-zuki", { kind: "chokuZuki" }, "left"),
    chokuZuki("martial-choku-zuki-right-lead", { kind: "chokuZuki", lead: "right" }, "right"),
    chokuZuki("martial-choku-zuki-staged", {
      ...WIDE,
      kind: "chokuZuki", count: 4, extend: 0.28, pause: 0.15,
      left: { posture: { joints: {
        leftUpperArm: { flexion: 85 }, leftLowerArm: { flexion: 5 },
        rightUpperArm: { flexion: -15 }, rightLowerArm: { flexion: 95 },
      } } },
      right: { posture: { joints: {
        rightUpperArm: { flexion: 85 }, rightLowerArm: { flexion: 5 },
        leftUpperArm: { flexion: -15 }, leftLowerArm: { flexion: 95 },
      } } },
    }, "left"),
    taiChiPush(),
    frontStance(),
    wingChunStance(),
    karateStanceTransfer(),
    taiChiTransfer(),
    taekwondoStanceReset(),
    muayThaiStanceReset(),
    capoeiraGinga("left"),
    capoeiraGinga("right"),
    sumoShiko("left"),
    sumoShiko("right"),
    linkedStaged(),
  ];
}

function horseStance(): IMotionFeatureCase {
  return form("martial-horse-stance", { kind: "horseStance", hold: 0.8 }, [
    { type: "order", instants: [at("ready"), at("relax")] },
    { type: "last", from: at("ready"), to: at("relax"), minimum: 0.79, maximum: 0.81 },
    ...wide(),
    ...SIDES.flatMap((side) => chambered(side, HELD)),
  ]);
}

/** The fist of the standing side first, then in turn. */
function chokuZuki(name: string, props: Form, lead: AutoMovieHumanSide): IMotionFeatureCase {
  const punches = [0, 1, 2, 3].map((i) => ({
    side: i % 2 === 0 ? opposite(lead) : lead, from: at(i === 0 ? "ready" : `draw${i}`), out: at(`stroke${i + 1}`),
  }));
  return form(name, props, [
    { type: "order", instants: punches.flatMap(({ from, out }) => [from, out]) },
    ...wide(),
    ...punches.flatMap(({ side, from, out }): readonly IMotionFeaturePromise[] => {
      const met: IMotionFeatureCase.IAt = { type: "at", instants: [out] };
      return [
        extended(side, met),
        ...chambered(opposite(side), met),
        {
          type: "past", point: fist(side), of: fist(opposite(side)), along: AHEAD,
          per: ARM, minimum: 0.6, during: met,
        },
        // A punch takes at most 0.4 s: VencesBrito et al. (2011), https://doi.org/10.1016/j.jelekin.2011.09.007.
        { type: "last", from, to: out, maximum: 0.4 },
      ];
    }),
    // Each fist goes out and comes back twice.
    ...SIDES.map((side): IMotionFeaturePromise => ({
      type: "swings", point: fist(side), along: AHEAD, count: 2, least: 0.2,
      during: { type: "between", from: at("ready"), to: { type: "film", bound: "end" } },
    })),
  ]);
}

function taiChiPush(): IMotionFeatureCase {
  return form("martial-tai-chi-push", { kind: "taiChiPush" }, [
    ...PHRASE,
    ...ahead("left", 1.35, 1.55),
    ...shifts(),
    ...SIDES.flatMap((side): readonly IMotionFeaturePromise[] => [
      { type: "past", point: palm(side), of: shoulder(side), along: AHEAD, per: ARM, minimum: 0.75, during: when("stroke") },
      { type: "past", point: palm(side), of: shoulder(side), along: AHEAD, per: ARM, maximum: 0.6, during: when("ready", "relax") },
      // Slow all the way, and nowhere faster than half a metre a second.
      { type: "fastest", point: palm(side), during: FILM, maximum: 0.5 },
    ]),
  ]);
}

function frontStance(): IMotionFeatureCase {
  return form("martial-front-stance", { kind: "frontStance" }, [
    { type: "order", instants: [at("ready"), at("relax")] },
    ...ahead("left", 1.45, 1.65),
    { type: "bend", bone: "leftLowerLeg", axis: "flexion", during: HELD, minimum: 50, maximum: 75 },
    { type: "bend", bone: "rightLowerLeg", axis: "flexion", during: HELD, maximum: 18 },
    ...SIDES.flatMap((side) => chambered(side, HELD)),
  ]);
}

/** One hand asks ahead on the midline and the other guards behind it. */
function wingChunStance(): IMotionFeatureCase {
  return form("martial-wing-chun-stance", { kind: "wingChunStance" }, [
    { type: "order", instants: [at("ready"), at("relax")] },
    ...ahead("left", 0.5, 0.7),
    ...SIDES.map((side): IMotionFeaturePromise => ({
      type: "bend", bone: `${side}LowerLeg`, axis: "flexion", during: HELD, minimum: 18, maximum: 42,
    })),
    { type: "past", point: palm("left"), of: palm("right"), along: AHEAD, per: ARM, minimum: 0.2, during: HELD },
    // Both hands are within the width of the shoulders, near the midline.
    ...SIDES.map((side): IMotionFeaturePromise => ({
      type: "past", point: palm(side), of: { type: "joint", bone: "neck" }, along: outward(side),
      per: { measures: ["shoulderHalfWidth"] }, minimum: -0.5, maximum: 0.6, during: HELD,
    })),
  ]);
}

/** A low block over the front knee, back onto the rear leg, then ahead into the other fist's punch. */
function karateStanceTransfer(): IMotionFeatureCase {
  return form("martial-karate-transfer", { kind: "karateStanceTransfer" }, [
    ...PHRASE,
    ...ahead("left", 1.45, 1.65),
    { type: "bend", bone: "leftLowerLeg", axis: "flexion", during: when("ready", "relax"), minimum: 50 },
    { type: "bend", bone: "leftLowerLeg", axis: "flexion", during: when("stroke"), maximum: 28 },
    { type: "bend", bone: "rightLowerLeg", axis: "flexion", during: when("stroke"), minimum: 50 },
    { type: "bend", bone: "rightLowerLeg", axis: "flexion", during: when("ready", "relax"), maximum: 18 },
    ...hipsGo("ready", "stroke", -1),
    ...hipsGo("stroke", "relax", 1),
    { type: "past", point: shoulder("left"), of: fist("left"), along: UP, per: ARM, minimum: 0.5, during: when("ready") },
    extended("right", when("relax")),
    ...chambered("left", when("relax")),
  ]);
}

/** The palms rise before the chest as the weight goes ahead and draw down as it goes back. */
function taiChiTransfer(): IMotionFeatureCase {
  return form("martial-tai-chi-transfer", { kind: "taiChiTransfer" }, [
    ...PHRASE,
    ...ahead("left", 1.35, 1.55),
    ...shifts(),
    ...SIDES.flatMap((side): readonly IMotionFeaturePromise[] => [
      { type: "travel", point: palm(side), from: at("ready"), to: at("stroke"), measure: "height", per: ARM, minimum: 0.15 },
      { type: "travel", point: palm(side), from: at("stroke"), to: at("relax"), measure: "height", per: ARM, maximum: -0.15 },
      { type: "fastest", point: palm(side), during: FILM, maximum: 0.5 },
    ]),
  ]);
}

/** The body turns side on over both feet and rises into a tall stance under a low front arm. */
function taekwondoStanceReset(): IMotionFeatureCase {
  return form("martial-taekwondo-reset", { kind: "taekwondoStanceReset" }, [
    ...PHRASE,
    ...ahead("left", 0.9, 1.1),
    {
      type: "turned", point: shoulder("left"), of: shoulder("left"), from: at("ready"), to: at("stroke"),
      about: { point: { type: "joint", bone: "hips" }, at: at("ready") }, degrees: -35, within: 0.12,
    },
    { type: "travel", point: { type: "joint", bone: "hips" }, from: at("stroke"), to: at("relax"), measure: "height", minimum: 0.01 },
    { type: "past", point: shoulder("left"), of: fist("left"), along: UP, per: ARM, minimum: 0.35, during: when("stroke", "relax") },
    { type: "past", point: fist("left"), of: fist("right"), along: AHEAD, per: ARM, minimum: 0.1, during: when("stroke", "relax") },
  ]);
}

/** Both fists stay high as the weight rocks onto the rear leg and back. */
function muayThaiStanceReset(): IMotionFeatureCase {
  return form("martial-muay-thai-reset", { kind: "muayThaiStanceReset" }, [
    ...PHRASE,
    ...ahead("left", 0.7, 0.9),
    ...hipsGo("ready", "stroke", -1),
    ...hipsGo("stroke", "relax", 1),
    ...SIDES.map((side): IMotionFeaturePromise => ({
      type: "past", point: fist(side), of: shoulder(side), along: UP, per: ARM, minimum: 0.1, during: HELD,
    })),
    { type: "past", point: fist("left"), of: fist("right"), along: AHEAD, per: ARM, minimum: 0, during: HELD },
  ]);
}

/** The foot steps behind the other, the body sinks and that side's arm guards the face. */
function capoeiraGinga(lead: AutoMovieHumanSide): IMotionFeatureCase {
  const rear = opposite(lead);
  return form(`martial-ginga-${lead}`, { kind: "capoeiraGinga", lead }, [
    ...PHRASE,
    ...ahead(rear, 1.3, 1.5),
    { type: "bend", bone: `${rear}LowerLeg`, axis: "flexion", during: when("ready", "stroke", "relax"), minimum: 45 },
    { type: "travel", point: { type: "joint", bone: "hips" }, from: at("ready"), to: at("stroke"), measure: "height", maximum: -0.02 },
    // The guarding palm is before the face, the other arm is behind it.
    { type: "past", point: palm(lead), of: palm(rear), along: AHEAD, per: ARM, minimum: 0.2, during: HELD },
    { type: "past", point: palm(lead), of: palm(rear), along: UP, per: ARM, minimum: 0.5, during: HELD },
    { type: "past", point: palm(lead), of: shoulder(lead), along: UP, per: ARM, minimum: 0, during: HELD },
  ]);
}

/** One straight leg goes high to the side, stamps down wide and the body sinks between both knees. */
function sumoShiko(lead: AutoMovieHumanSide): IMotionFeatureCase {
  return form(`martial-shiko-${lead}`, { kind: "sumoShiko", lead }, [
    ...PHRASE,
    {
      type: "past", point: sole(lead), of: sole(opposite(lead)), along: UP,
      per: { measures: ["thigh", "shank"] }, minimum: 0.35, during: when("raised"),
    },
    { type: "bend", bone: `${lead}UpperLeg`, axis: "abduction", during: when("raised"), minimum: 55 },
    {
      type: "apart", a: sole("left"), b: sole("right"), on: "floor",
      per: { measures: ["shoulderHalfWidth"] }, minimum: 4.9, maximum: 5.1, during: HELD,
    },
    ...SIDES.map((side): IMotionFeaturePromise => ({
      type: "bend", bone: `${side}LowerLeg`, axis: "flexion", during: when("stroke"), minimum: 85,
    })),
    { type: "travel", point: { type: "joint", bone: "hips" }, from: at("ready"), to: at("stroke"), measure: "height", maximum: -0.03 },
    { type: "travel", point: { type: "joint", bone: "hips" }, from: at("stroke"), to: at("relax"), measure: "height", minimum: 0.03 },
  ]);
}

/** A linked phrase of the author's own postures: down on both knees and up again. */
function linkedStaged(): IMotionFeatureCase {
  const deep = { posture: { joints: { leftLowerLeg: { flexion: 80 }, rightLowerLeg: { flexion: 80 } } } };
  return form("martial-linked-staged", {
    ...WIDE, kind: "sumoShiko", hands: "flat",
    outward: { ...deep, seconds: 0.6 }, inward: { ...WIDE.ready, seconds: 0.6 },
  }, [
    ...PHRASE,
    ...wide(),
    { type: "bend", bone: "leftLowerLeg", axis: "flexion", during: when("stroke"), minimum: 70 },
    { type: "last", from: at("ready"), to: at("stroke"), minimum: 0.59, maximum: 0.61 },
  ]);
}

/** The first beat, the second and the last one follow each other. */
const PHRASE: readonly IMotionFeaturePromise[] = [
  { type: "order", instants: [at("ready"), at("stroke"), at("relax")] },
];

/** The sole of `front` is this many thighs ahead of the other one while both are planted. */
function ahead(front: AutoMovieHumanSide, minimum: number, maximum: number): readonly IMotionFeaturePromise[] {
  return [{
    type: "past", point: sole(front), of: sole(opposite(front)), along: AHEAD,
    per: { measures: ["thigh"] }, minimum, maximum, during: HELD,
  }];
}

/** The weight goes over the front leg and back over the rear one, which bends for it. */
function shifts(): readonly IMotionFeaturePromise[] {
  return [
    ...hipsGo("ready", "stroke", 1),
    ...hipsGo("stroke", "relax", -1),
    { type: "bend", bone: "leftLowerLeg", axis: "flexion", during: when("stroke"), minimum: 38 },
    { type: "bend", bone: "rightLowerLeg", axis: "flexion", during: when("ready", "relax"), minimum: 38 },
  ];
}

function hipsGo(from: string, to: string, way: 1 | -1): readonly IMotionFeaturePromise[] {
  return [{
    type: "travel", point: { type: "joint", bone: "hips" }, from: at(from), to: at(to),
    along: { x: 0, y: 0, z: way }, per: { measures: ["thigh"] }, minimum: 0.1,
  }];
}

/** The arm is out by at least 0.85 of its length, straight ahead of its shoulder. */
function extended(side: AutoMovieHumanSide, during: IMotionFeatureCase.Span): IMotionFeaturePromise {
  return { type: "past", point: fist(side), of: shoulder(side), along: AHEAD, per: ARM, minimum: 0.85, during };
}

/** The fist is drawn back to the side over a bent elbow, below its shoulder. */
function chambered(side: AutoMovieHumanSide, during: IMotionFeatureCase.Span): readonly IMotionFeaturePromise[] {
  return [
    { type: "past", point: shoulder(side), of: fist(side), along: UP, minimum: 0, during },
    { type: "bend", bone: `${side}LowerArm`, axis: "flexion", during, minimum: 70 },
  ];
}

function form(
  name: string, props: Form, promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "martialArt", location: here(), ...AutoMovieMotionHumanMartialArt.martialArt(props),
    }),
    promises: [...promises, { type: "end", base: "standing" }],
  };
}

/** The feet hold two shoulder widths apart and both knees stay bent, below the 165 degrees inside of a straight leg. */
function wide(): readonly IMotionFeaturePromise[] {
  return [
    {
      type: "apart", a: sole("left"), b: sole("right"), on: "floor",
      per: { measures: ["shoulderHalfWidth"] }, minimum: 3.9, maximum: 4.1, during: HELD,
    },
    ...SIDES.map((side): IMotionFeaturePromise => ({
      type: "bend", bone: `${side}LowerLeg`, axis: "flexion", during: HELD, minimum: 15,
    })),
  ];
}

function fist(side: AutoMovieHumanSide): IMotionFeaturePoint {
  return { type: "socket", socket: side === "left" ? "fistLeft" : "fistRight" };
}

function shoulder(side: AutoMovieHumanSide): IMotionFeaturePoint {
  return { type: "joint", bone: side === "left" ? "leftUpperArm" : "rightUpperArm" };
}

function palm(side: AutoMovieHumanSide): IMotionFeaturePoint {
  return { type: "socket", socket: side === "left" ? "palmLeft" : "palmRight" };
}

function sole(side: AutoMovieHumanSide): IMotionFeaturePoint {
  return { type: "socket", socket: side === "left" ? "soleLeft" : "soleRight" };
}

function opposite(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}

/** The performer faces +Z, so the left is +X. */
function outward(side: AutoMovieHumanSide): IAutoMovieVector3 {
  return { x: side === "left" ? 1 : -1, y: 0, z: 0 };
}

function when(...events: readonly string[]): IMotionFeatureCase.IAt {
  return { type: "at", instants: events.map(at) };
}

/** An event of the form. */
function at(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "martialArt" };
}

/** The left sole's place from the right one, in lengths of the performer. */
type Shares = NonNullable<IAutoMovieMotionFrameTargetProportional.ILength["shares"]>;

function stepped(out: Shares, ahead: Shares): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional", of: { type: "site", site: "soleRight" }, axes: "heading",
    x: { shares: out }, z: { shares: ahead },
  };
}

type Form = AutoMovieMotionHumanMartialArt.IForm;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const ARM: { measures: readonly ("upperArm" | "forearm")[] } = { measures: ["upperArm", "forearm"] };

/** While both feet are planted in the form. */
const HELD: IMotionFeatureCase.IBetween = { type: "between", from: at("ready"), to: at("relax") };

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const FILM: IMotionFeatureCase.IBetween = {
  type: "between", from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" },
};

/** Two shoulder widths apart over bent knees: the angles and seconds are choices of the cases. */
const WIDE: AutoMovieMotionHumanMartialArt.IStep = {
  lead: "left",
  target: stepped({ shoulderHalfWidth: 4 }, {}),
  lift: 0.05,
  shift: 0.25,
  enter: 0.4,
  ready: { posture: { joints: {
    leftUpperLeg: { flexion: 35, abduction: 20 }, rightUpperLeg: { flexion: 35, abduction: 20 },
    leftLowerLeg: { flexion: 45 }, rightLowerLeg: { flexion: 45 },
  } } },
  exit: 0.4,
  settle: 0.25,
};
