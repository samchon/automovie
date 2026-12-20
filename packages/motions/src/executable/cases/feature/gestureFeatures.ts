import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { need } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Kind = IAutoMovieMotionHumanGestureStroke.Kind;
type Stroke = IAutoMovieMotionHumanGesture.IStroke;
type Stage = Partial<Record<Exclude<Kind, "point" | "palmsTogether">, Stroke>> & {
  point?: { clock: Stroke["clock"]; side: AutoMovieHumanSide };
  palmsTogether?: Omit<Exclude<Parameters<typeof AutoMovieMotionHumanEveryday.gesture>[0], Stroke>, "kind">;
};

/**
 * Each gesture keeps its four phases in order. A gesture that holds the hand on
 * the face or the palms together keeps that contact through its stroke, and a
 * nod or a head shake keeps its swing inside the range of a conversational one.
 */
export function gestureFeatures(stage: Stage = {}): readonly IMotionFeatureCase[] {
  return KINDS.map((kind) => gesture(kind, stage));
}

/** One gesture played from a stand. */
function gesture(
  kind: Kind,
  stage: Stage,
): IMotionFeatureCase {
  return {
    name: `gesture-${kind}`,
    location: { file: "packages/motions/src/executable/cases/feature/gestureFeatures.ts", line: 36, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "gesture",
        location: { file: "packages/motions/src/executable/cases/feature/gestureFeatures.ts", line: 41, column: 9 },
        ...AutoMovieMotionHumanEveryday.gesture(stroke(stage, kind)),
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

function stroke(stage: Stage, kind: Kind): Parameters<typeof AutoMovieMotionHumanEveryday.gesture>[0] {
  if (kind === "palmsTogether")
    return { ...need(stage.palmsTogether, "Joined palms need a contact frame and hold."), kind };
  if (kind === "point") {
    const { clock, side } = need(stage.point, "Pointing needs a hand and stroke clock.");
    return {
      clock,
      operations: [{
        type: "reachPoint",
        props: {
          side, times: { point: "strokeStart", relax: "end" },
          target: { type: "world", transform: { position: GOAL, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        },
      }],
    };
  }
  return need(stage[kind], `${kind} needs an authored gesture clock and operations.`);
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
