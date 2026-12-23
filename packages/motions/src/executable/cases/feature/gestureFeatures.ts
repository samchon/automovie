import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanGestureStroke,
} from "@automovie/interface";

import type { AutoMovieMotionHumanGesture } from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanGesture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGestureTemplates as Templates } from "../../../templates/expression/expressive/AutoMovieMotionHumanGestureTemplates";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Gesture = Extract<AutoMovieMotionHumanGesture.Props, { kind: string }>;

/**
 * Each kind of the gesture template keeps its four phases in order. A gesture
 * that holds the hand on the face or the palms together keeps that contact
 * through its stroke, and a nod or a head shake keeps its swing inside the range
 * of a conversational one.
 */
export function gestureFeatures(): readonly IMotionFeatureCase[] {
  return GESTURES.map(gesture);
}

/** One gesture played from a stand. */
function gesture(props: Gesture): IMotionFeatureCase {
  const { kind } = props;
  const location = { file: "packages/motions/src/executable/cases/feature/gestureFeatures.ts", line: 30, column: 5 };
  return {
    name: `gesture-${kind}`,
    location,
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "gesture", location, ...AutoMovieMotionHumanEveryday.gesture(props),
      });
    },
    promises: [
      {
        type: "order",
        instants: ["prepare", "strokeStart", "strokeEnd", "retract"],
      },
      ...own(kind),
    ],
  };
}

/** The promises one gesture makes besides its phases. */
function own(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
): IMotionFeaturePromise[] {
  const stroke: IMotionFeatureCase.Span = {
    type: "between",
    from: "strokeStart",
    to: "strokeEnd",
  };
  switch (kind) {
    case "touchFace":
    case "pushGlasses":
    case "scratchHead":
      return [
        {
          type: "meet",
          a: { type: "region", region: "indexTipRight" },
          b: { type: "region", region: TOUCHED[kind] },
          during: stroke,
        },
      ];
    case "palmsTogether":
      return [
        {
          type: "meet",
          a: { type: "socket", socket: "palmLeft" },
          b: { type: "socket", socket: "palmRight" },
          during: stroke,
          flat: true,
        },
      ];
    case "nod":
    case "shakeHead":
      // Hadar, Steiner, Grant and Rose 1983, Hum Mov Sci 2:35: the swing of a
      // conversational nod or shake stays within 20 degrees.
      return [
        {
          type: "bend",
          bone: "head",
          axis: kind === "nod" ? "flexion" : "twist",
          minimum: -20,
          maximum: 20,
          during: stroke,
        },
      ];
    case "beckon":
    case "bow":
    case "cheer":
    case "chinLift":
    case "clap":
    case "fistPump":
    case "palmsUp":
    case "point":
    case "raiseHand":
    case "rubHands":
    case "shrug":
    case "slump":
    case "squareShoulders":
    case "stopPalm":
    case "thumbsDown":
    case "wave":
    default:
      return [];
  }
}

/** The face region each self-touch reaches. */
const TOUCHED = {
  touchFace: "forehead",
  pushGlasses: "noseBridge",
  scratchHead: "templeRight",
} as const;

/** The seconds the gestures below take to come up, stay and go. */
const TIMES = { approach: 0.35, hold: 0.35, retract: 0.35 } as const;

/** The gestures that move the hands, the head or the trunk. Their numbers are authored choices. */
const GESTURES: readonly Gesture[] = [
  { ...TIMES, kind: "wave", side: "right", from: crown("right", 1.4, -0.05), to: crown("right", 1.9, -0.05), count: 3, cycle: 0.32 },
  { ...TIMES, kind: "raiseHand", side: "right", at: crown("right", 1, 0.18) },
  {
    ...TIMES, kind: "cheer", count: 1, cycle: 0.35,
    from: { left: crown("left", 1.4, 0.12), right: crown("right", 1.4, 0.12) },
    to: { left: crown("left", 1.4, 0.02), right: crown("right", 1.4, 0.02) },
  },
  { ...TIMES, kind: "stopPalm", side: "right", at: chest("right", 0.9, 0.08, 1.15) },
  {
    ...TIMES, kind: "point", side: "right",
    target: { type: "world", transform: { position: { x: 1.5, y: 2.2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  },
  { ...TIMES, kind: "palmsUp", left: chest("left", 1.1, -0.22, 0.9), right: chest("right", 1.1, -0.22, 0.9) },
  {
    ...TIMES, kind: "beckon", side: "right", count: 2, cycle: 0.32,
    from: chest("right", 0.9, 0.02, 1), to: chest("right", 0.9, 0.06, 0.72),
  },
  { ...TIMES, kind: "clap", site: chest("right", 0, -0.08, 0.85), apart: 0.08, count: 4, cycle: 0.3 },
  { ...TIMES, kind: "rubHands", site: chest("right", 0, -0.08, 0.85), slide: 0.03, count: 2, cycle: 0.3 },
  {
    kind: "palmsTogether", approach: 0.4, hold: 0.6, retract: 0.4,
    site: { type: "proportional", of: { type: "site", site: "sternum" }, axes: "heading", z: { metres: 0.16 } },
  },
  { ...TIMES, kind: "touchFace", side: "right", region: TOUCHED.touchFace },
  { ...TIMES, kind: "pushGlasses", side: "right", count: 1, cycle: 0.45 },
  { ...TIMES, kind: "scratchHead", side: "right", count: 2, cycle: 0.45 },
  {
    kind: "shrug", approach: 0.3, hold: 0.35, retract: 0.35,
    angles: { leftShoulder: [0, 12, 0], rightShoulder: [0, 12, 0] },
    left: chest("left", 1.4, -0.2, 0.85), right: chest("right", 1.4, -0.2, 0.85),
  },
  { ...Templates.NODS.affirmative, kind: "nod" },
  { ...Templates.HEAD_SHAKES.plain, kind: "shakeHead", side: "left" },
  { kind: "bow", depth: 30, approach: 0.4, hold: 0.35, retract: 0.45 },
  { ...Templates.CHIN_LIFTS.greeting, kind: "chinLift" },
  {
    kind: "squareShoulders", approach: 0.3, hold: 0.35,
    angles: { chest: [-8, 0, 0], leftShoulder: [-8, 3, 0], rightShoulder: [-8, 3, 0] },
  },
  { kind: "slump", approach: 0.35, hold: 0.35, angles: { chest: [14, 0, 0], head: [10, 0, 0] } },
];

/** A place ahead of the chest: shoulder half-widths out to a side, metres up and forearms ahead. */
function chest(side: AutoMovieHumanSide, out: number, up: number, ahead: number): IAutoMovieMotionFrameTargetProportional {
  return {
    type: "proportional", of: { type: "link", link: "chest" }, axes: "heading",
    x: { shares: { shoulderHalfWidth: side === "left" ? out : -out } },
    y: { metres: up }, z: { shares: { forearm: ahead } },
  };
}

/** A place ahead of the crown: shoulder half-widths out to a side and metres up. */
function crown(side: AutoMovieHumanSide, out: number, up: number): IAutoMovieMotionFrameTargetProportional {
  return {
    type: "proportional", of: { type: "site", site: "crown" }, axes: "heading",
    x: { shares: { shoulderHalfWidth: side === "left" ? out : -out } },
    y: { metres: up }, z: { metres: 0.12 },
  };
}
