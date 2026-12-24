import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import type { AutoMovieMotionHumanGesture } from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanGesture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGestureTemplates as Templates } from "../../../templates/expression/expressive/AutoMovieMotionHumanGestureTemplates";
import { HAND_BREADTHS, HANDS } from "../internal/bodyLengths";
import {
  actingBends, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder, actingPast, actingRises,
} from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Gesture = Extract<AutoMovieMotionHumanGesture.Props, { kind: string }>;

/**
 * Each kind of the gesture template keeps its four phases in order and shows what
 * gives the gesture its meaning: where the hand is, which way its palm faces, what
 * it touches, or how far each repetition moves it.
 */
export function gestureFeatures(): readonly IMotionFeatureCase[] {
  return GESTURES.map(gesture);
}

/** One gesture played from a stand. */
function gesture(props: Gesture): IMotionFeatureCase {
  const location = here();
  return {
    name: `gesture-${props.kind}`,
    location,
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "act", location, ...AutoMovieMotionHumanEveryday.gesture(props),
      });
    },
    promises: [actingOrder("prepare", "strokeStart", "strokeEnd", "retract"), ...own(props)],
  };
}

const SITE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const STROKE: IMotionFeatureCase.IBetween = actingDuring("strokeStart", "strokeEnd");
const HELD: IMotionFeatureCase.IBetween = actingDuring("strokeEnd", "retract");
const SIDES = ["left", "right"] as const;

/** The promises one gesture makes besides its phases. */
function own(props: Gesture): readonly IMotionFeaturePromise[] {
  switch (props.kind) {
    case "touchFace":
      return [actingMeets("indexTipRight", props.region, HELD)];
    case "pushGlasses":
      // The frame ends where it belongs, and every repetition comes up to it from below.
      return [
        actingMeets("indexTipRight", "noseBridge", HELD),
        ...swings("indexTipRight", props.count, DOWN, props.slide),
      ];
    case "scratchHead":
      return [
        {
          type: "meet", on: "surface", during: STROKE,
          a: { type: "region", region: "indexTipRight" }, b: { type: "region", region: "templeRight" },
        },
        ...swings("indexTipRight", props.count, DOWN, props.slide),
      ];
    case "raiseHand":
      return [actingPast("palmRight", "above", "crown", HELD, 0.18 - SITE), faces("right", "ahead", HELD)];
    case "stopPalm":
      return [
        actingPast("palmRight", "ahead", "shoulderRight", HELD, { minimum: 0.8, per: HANDS }),
        faces("right", "ahead", HELD), actingPast("middleTipRight", "above", "palmRight", HELD, { minimum: 0.6, per: HAND_BREADTHS }),
      ];
    case "thumbsDown":
      return [actingPast("thumbTipRight", "below", "indexTipRight", HELD, { minimum: 0.45, per: HAND_BREADTHS })];
    case "point":
      // From the knuckle to the tip the finger runs along the line to the target.
      return [{
        type: "past", point: { type: "region", region: "indexTipRight" },
        of: { type: "joint", bone: "rightIndexProximal" }, along: TO_GOAL, during: HELD, minimum: 0.7, per: HAND_BREADTHS,
      }];
    case "wave":
      return [
        faces("right", "ahead", STROKE), actingPast("middleTipRight", "above", "palmRight", STROKE, { minimum: 0.6, per: HAND_BREADTHS }),
        ...swings("palmRight", props.count, { x: -1, y: 0, z: 0 }, {
          minimum: WAVED.far - WAVED.near - 0.03, per: { measures: ["shoulderHalfWidth"] },
        }),
      ];
    case "beckon":
      return [
        faces("right", "behind", STROKE),
        ...swings("palmRight", props.count, { x: 0, y: 0, z: -1 }, {
          minimum: BECKONED.far - BECKONED.near - 0.02, per: { measures: ["forearm"] },
        }),
      ];
    case "fistPump":
      return swings("palmRight", props.count, DOWN, { minimum: props.pump.drop - 0.02, per: { measures: ["forearm"] } });
    case "palmsTogether":
      return [{
        type: "meet", flat: true, during: HELD,
        a: { type: "socket", socket: "palmLeft" }, b: { type: "socket", socket: "palmRight" },
      }];
    case "palmsUp":
      return SIDES.map((side) => faces(side, "above", HELD));
    case "shrug":
      return [
        ...SIDES.flatMap((side) => [
          faces(side, "above", HELD),
          {
            type: "travel", measure: "height", point: { type: "joint", bone: `${side}UpperArm` },
            from: actingEvent("start"), to: actingEvent("strokeEnd"), minimum: 0.12, per: HAND_BREADTHS,
          } satisfies IMotionFeaturePromise,
        ]),
        ...carried(SHRUGGED),
      ];
    case "clap":
      return [
        {
          type: "touches", count: props.count, during: STROKE, within: props.apart / 4,
          a: { type: "region", region: "palmLeft" }, b: { type: "region", region: "palmRight" },
        },
        {
          type: "meet", during: { type: "at", instants: turns(props.count) },
          a: { type: "region", region: "palmLeft" }, b: { type: "region", region: "palmRight" },
        },
      ];
    case "rubHands":
      return [
        {
          type: "meet", on: "surface", during: STROKE,
          a: { type: "region", region: "palmLeft" }, b: { type: "region", region: "palmRight" },
        },
        ...swings("palmLeft", props.count, { x: 0, y: 0, z: -1 }, 2 * props.slide),
        ...swings("palmRight", props.count, { x: 0, y: 0, z: 1 }, 2 * props.slide),
      ];
    case "cheer":
      return SIDES.flatMap((side) => [
        actingPast(sided("palm", side), "above", "crown", STROKE),
        ...swings(sided("palm", side), props.count, DOWN, CHEERED.near - CHEERED.far),
      ]);
    case "nod":
      return [
        turned("flexion", props.swing.head, 0.5 / props.count),
        ...(props.swing.neck === undefined ? [] : [turned("flexion", props.swing.neck, 0.5 / props.count, "neck")]),
        actingBends("head", "flexion", "strokeEnd", 0, "strokeStart"),
      ];
    case "shakeHead":
      // To the named side first, and past the middle to the other side before the next one.
      return [
        turned("twist", props.swing.head, 0.25 / props.count),
        turned("twist", -props.swing.head, 0.75 / props.count),
        actingBends("head", "twist", "strokeEnd", 0, "strokeStart"),
      ];
    case "chinLift":
      return [
        actingBends("head", "flexion", "strokeStart", -props.lift.head),
        actingRises("chin", "start", "strokeStart", { minimum: 0.06, per: HAND_BREADTHS }),
      ];
    case "bow":
      return [
        actingPast("crown", "ahead", "seat", HELD, { minimum: 1.3, per: HANDS }), actingRises("crown", "start", "strokeEnd", { maximum: -0.6, per: HAND_BREADTHS }),
      ];
    case "squareShoulders":
      return [
        ...SIDES.map((side): IMotionFeaturePromise => ({
          type: "travel", point: { type: "joint", bone: `${side}UpperArm` }, along: { x: 0, y: 0, z: -1 },
          from: actingEvent("start"), to: actingEvent("strokeEnd"), minimum: 0.06, per: HAND_BREADTHS,
        })),
        ...carried(SQUARED),
      ];
    case "slump":
      return [
        ...carried(SLUMPED), actingRises("crown", "start", "strokeEnd", { maximum: -0.12, per: HAND_BREADTHS }),
      ];
  }
}

/** The palm of a hand faces a way: it lies on that side of the back of the hand. */
function faces(
  side: AutoMovieHumanSide,
  way: Parameters<typeof actingPast>[1],
  during: IMotionFeatureCase.Span,
): IMotionFeaturePromise {
  return actingPast(sided("palm", side), way, sided("handBack", side), during, { minimum: 0.12, per: HAND_BREADTHS });
}

/** Each joint has the angles its carriage states once the stroke is over. */
function carried(carriage: Carriage): readonly IMotionFeaturePromise[] {
  return (Object.entries(carriage) as [keyof Carriage, [number, number, number]][]).flatMap(([bone, stated]) =>
    (["flexion", "abduction", "twist"] as const).flatMap((axis, i) =>
      stated[i] === 0 ? [] : [actingBends(bone, axis, "strokeEnd", stated[i]!)]));
}

/** A share of the way through the stroke. */
function through(share: number): IMotionFeatureCase.IShare {
  return { type: "share", from: actingEvent("strokeStart"), to: actingEvent("strokeEnd"), share };
}

/** The far end of each repetition. */
function turns(count: number): readonly IMotionFeatureCase.IShare[] {
  return Array.from({ length: count }, (_, i) => through((2 * i + 1) / (2 * count)));
}

/**
 * Every repetition carries a place to its far end and back to where it began.
 *
 * @param along The direction out, a unit vector of the world.
 * @param out The whole straight way in metres when the gesture states metres, at least half
 *   of it along that direction. Else how far it goes at least, in the lengths of the body
 *   that the gesture states it in.
 */
function swings(
  region: AutoMovieHumanoidRegion,
  count: number,
  along: IAutoMovieVector3,
  out: number | IMotionFeaturePromise.IBodyRange,
): readonly IMotionFeaturePromise[] {
  const point = { type: "region", region } as const;
  return [
    ...turns(count).flatMap((turn, i): IMotionFeaturePromise[] => [
      { type: "travel", point, from: through(i / count), to: turn, along, ...(typeof out === "number" ? { minimum: 0.5 * out } : out) },
      ...(typeof out === "number" ? [{
        type: "travel", point, from: through(i / count), to: turn, minimum: out - SITE, maximum: out + SITE,
      } satisfies IMotionFeaturePromise] : []),
    ]),
    actingMoves(region, "strokeStart", "strokeEnd", { maximum: SITE }),
  ];
}

/** The head or the neck has turned by these degrees since the stroke began, a share of the way through it. */
function turned(
  axis: IMotionFeaturePromise.IBend["axis"],
  degrees: number,
  share: number,
  bone: "head" | "neck" = "head",
): IMotionFeaturePromise {
  const slack: number = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
  return {
    type: "bend", bone, axis, since: actingEvent("strokeStart"),
    during: { type: "at", instants: [through(share)] }, minimum: degrees - slack, maximum: degrees + slack,
  };
}

const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

/** Where the pointing hand points, and the way there from about the shoulder. */
const GOAL: IAutoMovieVector3 = { x: 1.5, y: 2.2, z: 3 };
const TO_GOAL: IAutoMovieVector3 = { x: 0.48, y: 0.23, z: 0.847 };

/** The seconds the gestures below take to come up, stay and go. */
const TIMES = { approach: 0.35, hold: 0.35, retract: 0.35 } as const;

/** Which way a palm faces and its fingers point. */
const PALM = {
  ahead: { y: { x: 0, y: 0, z: 1 }, z: { x: 0, y: 1, z: 0 } },
  back: { y: { x: 0, y: 0, z: -1 }, z: { x: 0, y: 1, z: 0 } },
  up: { y: { x: 0, y: 1, z: 0 }, z: { x: 0, y: 0, z: 1 } },
} as const satisfies Record<string, IAutoMovieMotionFrameTargetProportional.IFacing>;

/** Half breadths of the shoulders a waving hand is out to its side, at the near end and at the far one. */
const WAVED = { near: 1.4, far: 1.9 } as const;

/** Lengths of the forearm a beckoning hand is ahead of the chest, drawn in and held out. */
const BECKONED = { near: 0.72, far: 1 } as const;

/** Metres a cheering hand is over the crown, up and shaken down. */
const CHEERED = { near: 0.12, far: 0.02 } as const;

/** Clinical `[flexion, abduction, twist]` degrees of the joints a carriage moves. */
type Carriage = Partial<Record<"chest" | "head" | "leftShoulder" | "rightShoulder", [number, number, number]>>;
const SHRUGGED: Carriage = { leftShoulder: [0, 12, 0], rightShoulder: [0, 12, 0] };
const SQUARED: Carriage = { chest: [-8, 0, 0], leftShoulder: [-8, 3, 0], rightShoulder: [-8, 3, 0] };
const SLUMPED: Carriage = { chest: [14, 0, 0], head: [10, 0, 0] };

/** Every kind of gesture. Their numbers are authored choices. */
const GESTURES: readonly Gesture[] = [
  {
    ...TIMES, kind: "wave", side: "right", count: 3, cycle: 0.32,
    from: crown("right", WAVED.near, -0.05), to: crown("right", WAVED.far, -0.05),
  },
  { ...TIMES, kind: "raiseHand", side: "right", at: crown("right", 1, 0.18) },
  {
    ...TIMES, kind: "cheer", count: 1, cycle: 0.35,
    from: { left: crown("left", 1.4, CHEERED.near), right: crown("right", 1.4, CHEERED.near) },
    to: { left: crown("left", 1.4, CHEERED.far), right: crown("right", 1.4, CHEERED.far) },
  },
  { ...TIMES, kind: "stopPalm", side: "right", at: chest("right", 0.9, 0.08, 1.15, PALM.ahead) },
  {
    // The knuckles point to the middle and the thumb, which stands out of the fist, down.
    ...TIMES, kind: "thumbsDown", side: "right",
    at: chest("right", 0.9, 0, 0.9, { y: { x: 1, y: 0, z: 0 }, z: { x: 0, y: 0, z: 1 } }),
  },
  {
    ...TIMES, kind: "point", side: "right",
    target: { type: "world", transform: { position: GOAL, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  },
  {
    ...TIMES, kind: "palmsUp",
    left: chest("left", 1.1, -0.22, 0.9, PALM.up), right: chest("right", 1.1, -0.22, 0.9, PALM.up),
  },
  {
    ...TIMES, kind: "beckon", side: "right", count: 2, cycle: 0.32,
    from: chest("right", 0.9, 0.02, BECKONED.far, PALM.back), to: chest("right", 0.9, 0.06, BECKONED.near, PALM.back),
  },
  {
    ...TIMES, kind: "fistPump", side: "right", count: 2, cycle: 0.4,
    pump: {
      place: { out: { shares: { shoulderHalfWidth: 1.2 } }, up: { shares: { stature: 0.72 } }, forward: { shares: { forearm: 0.9 } } },
      drop: 0.45,
    },
  },
  { ...TIMES, kind: "clap", site: chest("right", 0, -0.08, 0.85), apart: 0.08, count: 4, cycle: 0.3 },
  { ...TIMES, kind: "rubHands", site: chest("right", 0, -0.08, 0.85), slide: 0.03, count: 2, cycle: 0.3 },
  {
    kind: "palmsTogether", approach: 0.4, hold: 0.6, retract: 0.4,
    site: { type: "proportional", of: { type: "site", site: "sternum" }, axes: "heading", z: { metres: 0.16 } },
  },
  { ...TIMES, kind: "touchFace", side: "right", region: "forehead" },
  { ...TIMES, kind: "pushGlasses", side: "right", count: 1, cycle: 0.45, slide: 0.012 },
  { ...TIMES, kind: "scratchHead", side: "right", count: 2, cycle: 0.45, slide: 0.03 },
  {
    kind: "shrug", approach: 0.3, hold: 0.35, retract: 0.35,
    angles: SHRUGGED,
    left: chest("left", 1.4, -0.2, 0.85, PALM.up), right: chest("right", 1.4, -0.2, 0.85, PALM.up),
  },
  { ...Templates.NODS.affirmative, kind: "nod" },
  { ...Templates.HEAD_SHAKES.plain, kind: "shakeHead", side: "left" },
  { kind: "bow", depth: 30, approach: 0.4, hold: 0.35, retract: 0.45 },
  { ...Templates.CHIN_LIFTS.greeting, kind: "chinLift" },
  {
    kind: "squareShoulders", approach: 0.3, hold: 0.35,
    angles: SQUARED,
  },
  { kind: "slump", approach: 0.35, hold: 0.35, angles: SLUMPED },
];

/** A place ahead of the chest: shoulder half-widths out to a side, metres up and forearms ahead. */
function chest(
  side: AutoMovieHumanSide,
  out: number,
  up: number,
  ahead: number,
  facing?: IAutoMovieMotionFrameTargetProportional.IFacing,
): IAutoMovieMotionFrameTargetProportional {
  return {
    type: "proportional", of: { type: "link", link: "chest" }, axes: "heading",
    x: { shares: { shoulderHalfWidth: side === "left" ? out : -out } },
    y: { metres: up }, z: { shares: { forearm: ahead } },
    ...(facing === undefined ? {} : { facing }),
  };
}

/** A palm turned ahead beside the crown: shoulder half-widths out to a side and metres up. */
function crown(side: AutoMovieHumanSide, out: number, up: number): IAutoMovieMotionFrameTargetProportional {
  return {
    type: "proportional", of: { type: "site", site: "crown" }, axes: "heading",
    x: { shares: { shoulderHalfWidth: side === "left" ? out : -out } },
    y: { metres: up }, z: { metres: 0.12 }, facing: PALM.ahead,
  };
}
