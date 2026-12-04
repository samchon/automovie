import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";
import type { IHumanMinimumJerkSplineDerivatives } from "../../internal/posture-curves/IHumanMinimumJerkSplineDerivatives";
import { humanMinimumJerkSplineDerivatives } from "../../posture/internal/humanMinimumJerkSplineDerivatives";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import { humanQuinticSegmentPrepare } from "../../internal/posture-curves/quintic/humanQuinticSegmentPrepare";
import { prepareHumanQuinticSegmentPosition } from "../../internal/posture-curves/quintic/prepareHumanQuinticSegmentPosition";
import { prepareMixHumanPosture } from "../../posture/internal/prepareMixHumanPosture";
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
): (t: number) => IAutoMovieMotionHumanPosture {
  const { before, ratio, start, end }: IHumanSettle = props;
  const left: IAutoMovieVector3 = before(start).root;
  const frame: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
    context,
    props.frame,
  )().at;
  const expressed: (
    frame: IAutoMovieRigidTransform,
  ) => IAutoMovieMotionHumanPosture = prepareExpressed(props.posture);
  const landed: IAutoMovieVector3 = expressed(frame(end)).root;
  const stops: readonly IStop[] = [
    { time: start, at: coordinates(left) },
    ...props.via.map((point: IAutoMovieMotionFrameTarget, i: number): IStop => {
      const time: number =
        start + ((i + 1) * (end - start)) / (props.via.length + 1);
      return {
        time,
        at: coordinates(prepareHumanFrame(context, point)().at(time).position),
      };
    }),
    { time: end, at: coordinates(landed) },
  ];
  const slopes: readonly IHumanMinimumJerkSplineDerivatives[] =
    humanMinimumJerkSplineDerivatives(
      stops.map(({ time }: IStop): number => time),
      stops.map(({ at }: IStop): number[] => at),
    );
  const pieces: readonly IPiece[] = stops
    .slice(1)
    .map((next: IStop, i: number): IPiece => {
      const last: IStop = stops[i]!;
      return {
        time: last.time,
        along: prepareHumanQuinticSegmentPosition(
          humanQuinticSegmentPrepare(
            {
              position: last.at,
              velocity: slopes[i]!.velocity,
              acceleration: slopes[i]!.acceleration,
            },
            {
              position: next.at,
              velocity: slopes[i + 1]!.velocity,
              acceleration: slopes[i + 1]!.acceleration,
            },
            next.time - last.time,
          ),
        ),
      };
    });
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      pieces.length,
      (k: number): number => pieces[k]!.time,
    );
  return (t: number): IAutoMovieMotionHumanPosture => {
    if (t <= start) return before(t);
    const now: IAutoMovieMotionHumanPosture = expressed(frame(t));
    if (t >= end) return now;
    const weight: number = ratio(t);
    const piece: IPiece = pieces[after(t) - 1]!;
    const along: number[] = piece.along(t - piece.time);
    const leaving: IAutoMovieMotionHumanPosture = before(t);
    const fade: number = 1 - weight;
    return {
      ...prepareMixHumanPosture(leaving, now)(weight),
      root: {
        x:
          along[0]! +
          fade * (leaving.root.x - left.x) +
          weight * (now.root.x - landed.x),
        y:
          along[1]! +
          fade * (leaving.root.y - left.y) +
          weight * (now.root.y - landed.y),
        z:
          along[2]! +
          fade * (leaving.root.z - left.z) +
          weight * (now.root.z - landed.z),
      },
    };
  };
}

/* A point the root passes and its second. */
interface IStop {
  time: number;
  at: number[];
}

/* The root's curve from a second on, read from the second since it. */
interface IPiece {
  time: number;
  along: (t: number) => number[];
}

/*
 * A point as the spline's coordinates.
 */
function coordinates(point: IAutoMovieVector3): number[] {
  return [point.x, point.y, point.z];
}

/*
 * Prepare a posture given in a frame, placed in the world: its root carried by
 * the frame, and its heading composed after the frame's rotation in the
 * posture's own yaw-pitch-roll convention (`humanPostureHeading`). Joints
 * and limb goals are body-relative and pass through unchanged.
 */
function prepareExpressed(
  posture: IAutoMovieMotionHumanPosture,
): (frame: IAutoMovieRigidTransform) => IAutoMovieMotionHumanPosture {
  const heading: IAutoMovieQuaternion = humanPostureHeading(posture);
  const { root } = posture;
  return (frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanPosture => {
    const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      root,
    );
    return {
      ...posture,
      root: {
        x: frame.position.x + turned.x,
        y: frame.position.y + turned.y,
        z: frame.position.z + turned.z,
      },
      ...humanPostureHeadingAngles(
        AutoMovieEngineQuaternion.multiply(frame.rotation, heading),
      ),
    };
  };
}
