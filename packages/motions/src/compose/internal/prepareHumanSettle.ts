import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { humanMinimumJerkSplineDerivatives } from "../../posture/internal/humanMinimumJerkSplineDerivatives";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import { humanQuinticSegmentPosition } from "../../posture/internal/humanQuinticSegmentPosition";
import { humanQuinticSegmentPrepare } from "../../posture/internal/humanQuinticSegmentPrepare";
import type { IHumanMinimumJerkSplineDerivatives } from "../../posture/internal/IHumanMinimumJerkSplineDerivatives";
import type { IHumanQuinticSegmentSegment } from "../../posture/internal/IHumanQuinticSegmentSegment";
import { mixHumanPosture } from "../../posture/internal/mixHumanPosture";
import type { IHumanSettle } from "./IHumanSettle";

/*
 * A body settling from a moving posture into one held in a frame that may move.
 * The root's path is prepared once, on the via points at their own seconds and
 * the target where the frame holds it as the window closes, a minimum-jerk
 * spline (Flash and Hogan 1985). A second reads both ends live: the leaving
 * posture's movement since the window opened fades out as the target's movement
 * since it closes fades in.
 * Parameter context: The occurrence's context.
 * Parameter props: The posture left, the posture reached, its frame, the way
 * and the window.
 * Returns: The posture at a second.
 */
export function prepareHumanSettle(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanSettle,
): (seconds: number) => IAutoMovieMotionHumanPosture {
  const { from, to }: IHumanSettle = props;
  const start: IAutoMovieMotionHumanPosture = props.before(from);
  function target(seconds: number): IAutoMovieMotionHumanPosture {
    return expressed(
      props.posture,
      AutoMovieMotionHumanFrame.at(context, { target: props.frame, seconds }),
    );
  }
  const landed: IAutoMovieMotionHumanPosture = target(to);
  const times: readonly number[] = [
    from,
    ...props.via.map(
      (_: IAutoMovieMotionFrameTarget, i: number): number =>
        from + ((i + 1) * (to - from)) / (props.via.length + 1),
    ),
    to,
  ];
  const coordinates: number[][] = [
    start.root,
    ...props.via.map(
      (point: IAutoMovieMotionFrameTarget, i: number): IAutoMovieVector3 =>
        AutoMovieMotionHumanFrame.at(context, {
          target: point,
          seconds: times[i + 1]!,
        }).position,
    ),
    landed.root,
  ].map((p: IAutoMovieVector3): number[] => [p.x, p.y, p.z]);
  const slopes: IHumanMinimumJerkSplineDerivatives =
    humanMinimumJerkSplineDerivatives([...times], coordinates);
  const segments: readonly IHumanQuinticSegmentSegment[] = times
    .slice(1)
    .map(
      (end: number, i: number): IHumanQuinticSegmentSegment =>
        humanQuinticSegmentPrepare(
          {
            position: coordinates[i]!,
            velocity: slopes.velocities[i]!,
            acceleration: slopes.accelerations[i]!,
          },
          {
            position: coordinates[i + 1]!,
            velocity: slopes.velocities[i + 1]!,
            acceleration: slopes.accelerations[i + 1]!,
          },
          end - times[i]!,
        ),
    );
  return (seconds: number): IAutoMovieMotionHumanPosture => {
    if (seconds <= from) return props.before(seconds);
    const now: IAutoMovieMotionHumanPosture = target(seconds);
    if (seconds >= to) return now;
    const share: number = props.share(seconds);
    let i: number = 0;
    while (i < segments.length - 1 && seconds > times[i + 1]!) i += 1;
    const along: number[] = humanQuinticSegmentPosition(
      segments[i]!,
      seconds - times[i]!,
    );
    const left: IAutoMovieMotionHumanPosture = props.before(seconds);
    const fade: number = 1 - share;
    return {
      ...mixHumanPosture(left, now, share),
      root: {
        x:
          along[0]! +
          fade * (left.root.x - start.root.x) +
          share * (now.root.x - landed.root.x),
        y:
          along[1]! +
          fade * (left.root.y - start.root.y) +
          share * (now.root.y - landed.root.y),
        z:
          along[2]! +
          fade * (left.root.z - start.root.z) +
          share * (now.root.z - landed.root.z),
      },
    };
  };
}

/*
 * A posture given in a frame, placed in the world: its root carried by the
 * frame, and its heading composed after the frame's rotation in the
 * posture's own yaw-pitch-roll convention (`humanPostureHeading`). Joints
 * and limb goals are body-relative and pass through unchanged.
 */
function expressed(
  posture: IAutoMovieMotionHumanPosture,
  frame: IAutoMovieRigidTransform,
): IAutoMovieMotionHumanPosture {
  const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    posture.root,
  );
  return {
    ...posture,
    root: {
      x: frame.position.x + turned.x,
      y: frame.position.y + turned.y,
      z: frame.position.z + turned.z,
    },
    ...humanPostureHeadingAngles(
      AutoMovieEngineQuaternion.multiply(
        frame.rotation,
        humanPostureHeading(posture),
      ),
    ),
  };
}
