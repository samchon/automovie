import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

type Instant = IAutoMovieMotionHumanGesture.Instant;

/** The knuckles' flexion in a beckon, degrees (provisional). */
const CURL: number = 67.5;

/** The finger joints that curl in a beckon. */
const FINGERS: readonly (readonly [AutoMovieHumanoidBone, AutoMovieHumanoidBone])[] = [
  ["leftIndexProximal", "rightIndexProximal"],
  ["leftIndexIntermediate", "rightIndexIntermediate"],
  ["leftIndexDistal", "rightIndexDistal"],
  ["leftMiddleProximal", "rightMiddleProximal"],
  ["leftMiddleIntermediate", "rightMiddleIntermediate"],
  ["leftMiddleDistal", "rightMiddleDistal"],
  ["leftRingProximal", "rightRingProximal"],
  ["leftRingIntermediate", "rightRingIntermediate"],
  ["leftRingDistal", "rightRingDistal"],
  ["leftLittleProximal", "rightLittleProximal"],
  ["leftLittleIntermediate", "rightLittleIntermediate"],
  ["leftLittleDistal", "rightLittleDistal"],
];

/**
 * State the joints a gesture turns because no point of the body is brought
 * anywhere, in clinical degrees.
 *
 * A conversational nod is small and quick (Hadar et al. 1985, J Nonverbal Behav
 * 9:214). A bow folds at the hips, 30 degrees deep when the action states no
 * depth, among the conventional 15, 30 and 45. The other angles are provisional.
 */
export function declareGestureJoints(
  props: IAutoMovieMotionHumanGesture.IParams,
  side: AutoMovieHumanSide,
  count: number,
): readonly IAutoMovieMotionHumanOperand<Instant>[] {
  switch (props.kind) {
    case "nod":
      return [repeated({ head: [11.25, 0, 0] })];
    case "shakeHead":
      return [repeated({ head: [0, 0, 0] }, { head: [0, 0, 17.5] })];
    case "beckon":
      // A hand shape of its own meaning keeps its fingers.
      return props.shape === undefined
        ? [
            repeated(
              Object.fromEntries(
                FINGERS.map(
                  ([left, right]): [
                    AutoMovieHumanoidBone,
                    readonly [number, number, number],
                  ] => [side === "left" ? left : right, [CURL, 0, 0]],
                ),
              ),
            ),
          ]
        : [];
    case "shrug":
      return [
        held({
          leftShoulder: [0, 18, 0],
          rightShoulder: [0, 18, 0],
          head: [0, 4, 0],
        }),
      ];
    case "chinLift":
      return [held({ head: [-15, 0, 0] })];
    case "squareShoulders":
      return [
        held({
          leftShoulder: [-10.125, 0, 0],
          rightShoulder: [-10.125, 0, 0],
          chest: [-4, 0, 0],
        }),
      ];
    case "slump":
      return [
        held({
          chest: [12, 0, 0],
          spine: [6, 0, 0],
          head: [10.125, 0, 0],
          leftShoulder: [9.75, 0, 0],
          rightShoulder: [9.75, 0, 0],
        }),
      ];
    case "bow":
      return [
        {
          type: "trunkLean",
          props: {
            toward: { type: "heading", azimuth: 0 },
            angle: props.depth ?? 30,
            share: "hips",
            start: "prepare",
            end: "end",
            rise: { start: "prepare", end: "strokeStart" },
            fall: { start: "retract", end: "end" },
          },
        },
      ];
    case "cheer":
    case "clap":
    case "fistPump":
    case "palmsTogether":
    case "palmsUp":
    case "point":
    case "pushGlasses":
    case "raiseHand":
    case "rubHands":
    case "scratchHead":
    case "stopPalm":
    case "thumbsDown":
    case "touchFace":
    case "wave":
    default:
      return [];
  }

  function repeated(
    angles: IAutoMovieMotionHumanJoints.Angles,
    orbit?: IAutoMovieMotionHumanJoints.Angles,
  ): IAutoMovieMotionHumanOperand<Instant> {
    return {
      type: "of",
      props: {
        stroke: {
          type: "joint",
          angles,
          ...(orbit === undefined ? {} : { orbit }),
        },
        count,
        start: "strokeStart",
        end: "strokeEnd",
      },
    };
  }
}

/** Turn the joints in the preparation and let them back in the retraction. */
function held(
  angles: IAutoMovieMotionHumanJoints.Angles,
): IAutoMovieMotionHumanOperand<Instant> {
  return {
    type: "add",
    props: {
      angles,
      start: "prepare",
      end: "end",
      rise: { start: "prepare", end: "strokeStart" },
      fall: { start: "retract", end: "end" },
    },
  };
}
