import type {
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Each gesture keeps its four phases in order. A gesture that holds the hand on
 * the face or the palms together keeps that contact through its stroke, and a
 * nod or a head shake keeps its swing inside the range of a conversational one.
 */
export function gestureFeatures(): readonly IMotionFeatureCase[] {
  return KINDS.map(gesture);
}

/** One gesture played from a stand. */
function gesture(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
): IMotionFeatureCase {
  const params: IAutoMovieMotionHumanGesture.IParams = {
    kind,
    ...(kind === "point"
      ? { target: { kind: "point", at: GOAL, frame: "world" } }
      : {}),
    ...(kind === "touchFace" ? { region: "forehead" } : {}),
  };
  return {
    name: `gesture-${kind}`,
    location: { file: "packages/motions/src/executable/cases/feature/gestureFeatures.ts", line: 34, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "gesture",
      location: { file: "packages/motions/src/executable/cases/feature/gestureFeatures.ts", line: 38, column: 7 },
      ...AutoMovieMotionHumanEveryday.gesture(params),
    }),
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

/** The gestures that move the hands, the head or the trunk. */
const KINDS: readonly IAutoMovieMotionHumanGestureStroke.Kind[] = [
  "wave",
  "raiseHand",
  "cheer",
  "stopPalm",
  "point",
  "palmsUp",
  "beckon",
  "clap",
  "rubHands",
  "palmsTogether",
  "touchFace",
  "pushGlasses",
  "scratchHead",
  "shrug",
  "nod",
  "shakeHead",
  "bow",
  "chinLift",
  "squareShoulders",
  "slump",
];

/** The face region each self-touch reaches. */
const TOUCHED = {
  touchFace: "forehead",
  pushGlasses: "noseBridge",
  scratchHead: "templeRight",
} as const;

/** What a point aims at, world metres. */
const GOAL: IAutoMovieVector3 = { x: 1.5, y: 2.2, z: 3 };
