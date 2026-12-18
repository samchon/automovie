import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { GESTURE_AMPLITUDE } from "./GESTURE_AMPLITUDE";
import type { IGestureArm } from "./IGestureArm";
import { declareGesturePlace } from "./declareGesturePlace";

/**
 * Bring one hand to its place, stroke there, hold and return the arm.
 *
 * Where the palms meet, the left hand keeps its place and the right palm lies on
 * the left one. The repeated stroke varies its own size from cycle to cycle, and
 * a single push takes the gesture's spread.
 */
export function declareGestureArm(
  arm: IGestureArm,
  props: IAutoMovieMotionHumanGesture.IParams,
  side: AutoMovieHumanSide,
  count: number,
): IAutoMovieMotionHumanPartReachArm<IAutoMovieMotionHumanGesture.Instant>["props"] {
  const place: IAutoMovieMotionHumanGesture.IPlace = arm.place ??
    props.pump?.place ?? { out: {}, up: {}, forward: {} };
  const stroke: IGestureArm.IStroke | undefined =
    props.kind === "fistPump"
      ? {
          type: "pump",
          by: { out: 0, up: -(props.pump?.drop ?? 0), forward: 0 },
        }
      : arm.stroke;
  const sign: number = stroke?.opposed === true && side === "left" ? -1 : 1;
  const effector: IAutoMovieMotionHumanEffectorHand = {
    type: "hand",
    side,
    surface:
      props.aim === undefined
        ? arm.shape === "fist"
          ? "grip"
          : "palm"
        : props.aim.digit === "thumb"
          ? "thumbTip"
          : "indexTip",
  };
  const centre: IAutoMovieMotionHumanEffectorGoal = goal(
    declareGesturePlace(arm, place, side),
    arm.meets === "always",
  );
  const peak: IAutoMovieMotionHumanEffectorGoal =
    stroke === undefined ? centre : turned(stroke, sign);
  const first: IAutoMovieMotionHumanEffectorGoal =
    stroke?.type === "swing" ? peak : centre;
  return {
    side,
    start: "prepare",
    shape: arm.shape,
    ...(arm.elbow === undefined ? {} : { elbow: elbow(arm.elbow) }),
    stages: [
      { type: "goal", goal: first, start: "strokeStart" },
      ...strokes(),
      {
        type: "goal",
        goal: stroke?.type === "push" ? peak : first,
        start: "strokeEnd",
        end: "retract",
      },
    ],
    back: "end",
  };

  function strokes(): IAutoMovieMotionHumanReach.IStage<IAutoMovieMotionHumanGesture.Instant>[] {
    if (stroke === undefined || stroke.type === "push") return [];
    return [
      {
        type: "stroke",
        stroke: {
          type: "between",
          from: first,
          to: stroke.type === "pump" ? peak : turned(stroke, -sign),
        },
        count,
        start: "strokeStart",
        end: "strokeEnd",
      },
    ];
  }

  /** The hand's goal where the stroke turns. */
  function turned(
    { type, by }: IGestureArm.IStroke,
    way: number,
  ): IAutoMovieMotionHumanEffectorGoal {
    return goal(
      declareGesturePlace(arm, place, side, {
        by: { out: way * by.out, up: way * by.up, forward: way * by.forward },
        ...(type === "push" ? { factor: GESTURE_AMPLITUDE } : {}),
      }),
      arm.meets !== undefined,
    );
  }

  function goal(
    frame: IAutoMovieMotionFrameTargetProportional,
    met: boolean,
  ): IAutoMovieMotionHumanEffectorGoal {
    // The right palm slides along the left one, as far as its own place is.
    if (met && side === "right")
      return {
        effector,
        align: "contact",
        target: {
          type: "proportional",
          of: { type: "site", site: "palmLeft" },
          z: { from: frame },
        },
      };
    const placed: IAutoMovieMotionFrameTargetProportional =
      props.turn === undefined
        ? frame
        : { ...frame, yaw: side === "left" ? -props.turn : props.turn };
    return {
      effector,
      align: "frame",
      // A digit's tip faces along the digit, so the digit points where +Y does.
      target:
        props.aim === undefined
          ? placed
          : {
              ...placed,
              facing: {
                y: { x: 0, y: props.aim.toward === "up" ? 1 : -1, z: 0 },
                z: placed.facing!.y,
              },
            },
    };
  }

  function elbow(
    shares: IAutoMovieMotionHumanHand.IExplicitComponents,
  ): IAutoMovieMotionHumanReach.IElbow {
    return {
      type: "pole",
      target: {
        type: "proportional",
        of: { type: "root" },
        axes: "heading",
        x: {
          shares:
            side === "left"
              ? { shoulderHalfWidth: 1, upperArm: shares.out }
              : { shoulderHalfWidth: -1, upperArm: -shares.out },
        },
        y: { shares: { shoulderHeight: 1, upperArm: shares.up } },
        z: { shares: { upperArm: shares.forward } },
      },
    };
  }
}
