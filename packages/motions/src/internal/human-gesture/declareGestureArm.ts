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

import type { IGestureArm } from "./IGestureArm";
import { declareGesturePlace } from "./declareGesturePlace";

/** No excursion from the place. */
const STILL: IAutoMovieMotionHumanHand.IExplicitComponents = {
  out: 0,
  up: 0,
  forward: 0,
};

/** Bring one hand to its place, stroke there, hold and return the arm. */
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
  const centre: IAutoMovieMotionHumanEffectorGoal = goal(STILL);
  const peak: IAutoMovieMotionHumanEffectorGoal =
    stroke === undefined ? centre : goal(scaled(stroke.by, sign));
  const first: IAutoMovieMotionHumanEffectorGoal =
    stroke?.type === "swing" ? peak : centre;
  return {
    side,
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
          to: stroke.type === "pump" ? peak : goal(scaled(stroke.by, -sign)),
        },
        count,
        start: "strokeStart",
        end: "strokeEnd",
      },
    ];
  }

  function goal(
    by: IAutoMovieMotionHumanHand.IExplicitComponents,
  ): IAutoMovieMotionHumanEffectorGoal {
    const frame: IAutoMovieMotionFrameTargetProportional = declareGesturePlace(
      arm,
      place,
      side,
      by,
    );
    const turned: IAutoMovieMotionFrameTargetProportional =
      props.turn === undefined
        ? frame
        : { ...frame, yaw: side === "left" ? -props.turn : props.turn };
    return {
      effector,
      align: "frame",
      // A digit's tip faces along the digit, so the digit points where +Y does.
      target:
        props.aim === undefined
          ? turned
          : {
              ...turned,
              facing: {
                y: { x: 0, y: props.aim.toward === "up" ? 1 : -1, z: 0 },
                z: turned.facing!.y,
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

/** An excursion the same way or the opposite. */
function scaled(
  by: IAutoMovieMotionHumanHand.IExplicitComponents,
  sign: number,
): IAutoMovieMotionHumanHand.IExplicitComponents {
  return { out: sign * by.out, up: sign * by.up, forward: sign * by.forward };
}
