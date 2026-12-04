import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineSwingTwistRange,
} from "@automovie/engine";
import type {
  IAutoMovieAngleRange,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieSwingTwistRange,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareTravelHumanCurve } from "../../internal/prepared-motion-travel/prepareTravelHumanCurve";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";

/**
 * Check that display's ROM projection keeps the prepared glove's joint curves.
 *
 * The caller supplies stops, so each coordinate is monotone on a curve cell.
 * In a swing-twist joint an SO(3) travel ball bounds the moving swing direction.
 * The twist comes from the quaternion projected onto its twist axis and scalar
 * component (the same decomposition as the engine's ROM clamp). A ball on
 * that two-dimensional projection bounds the change of its polar angle.
 */
export function prepareHumanGloveJointBounds(
  body: IAutoMovieMotionHumanBody,
  tracks: readonly IAutoMovieMotionHumanPreparedJoint[],
): (start: number, end: number) => boolean {
  const checks: ICheck[] = tracks.map(({ bone, angles }): ICheck => {
    const own = body.bones[AutoMovieEngineBoneIndex[bone]]!;
    const constraint = AutoMovieEngineKinematics.getConstraint(
      bone,
      own.constraint,
    );
    const read = prepareReadPreparedVector(angles);
    const travel = prepareTravelHumanCurve(angles);
    function keeps({ x, y, z }: IAutoMovieVector3): boolean {
      const joint: IAutoMovieJointPose = body.projection.values(bone, x, y, z);
      return (joint.flexion ?? 0) === x &&
        (joint.abduction ?? 0) === y && (joint.twist ?? 0) === z;
    }
    const limits = constraint?.swingTwist;
    if (constraint === null || limits === undefined || limits === null)
      return (start, end): boolean => {
        const a: IAutoMovieVector3 = read(start);
        const b: IAutoMovieVector3 = read(end);
        if (a.x === b.x && a.y === b.y && a.z === b.z) return keeps(a);
        if (constraint?.abductionFlexed !== undefined &&
            constraint.abductionFlexed !== null) return false;
        const cap: number | null | undefined = constraint?.swingDeg;
        for (const x of [a.x, b.x])
          for (const y of [a.y, b.y])
            for (const z of [a.z, b.z]) {
              if (cap !== undefined && cap !== null &&
                  (Math.abs(x) > 180 || Math.abs(y) > 180)) return false;
              if (!keeps({ x, y, z })) return false;
            }
        return true;
      };
    const axes = AutoMovieEngineSwingTwistRange.fromAxes(
      bone,
      body.poseResolution.jointAxes[bone],
    );
    if (axes === undefined) return (): boolean => false;
    const frame = AutoMovieEngineSwingTwistRange.prepare(bone, axes, constraint);
    const swing = AutoMovieEngineSwingTwistRange.prepareRead(frame);
    const radius = prepareRadiusAround(frame);
    const alias = AutoMovieEngineMath.prepareNearestAngleAlias(limits.twist);
    return (start, end): boolean => {
      const first: IAutoMovieVector3 = read(start);
      if (!keeps(first) || !keeps(read(end))) return false;
      const change: number = (Math.sqrt(3) * travel(start, end) * Math.PI) / 180;
      if (change === 0) return true;
      const reading: IAutoMovieSwingTwistRange.IReading = swing(
        body.poseResolution.joint({
          bone, flexion: first.x, abduction: first.y, twist: first.z,
        }),
      );
      const polar: number = (reading.swing * Math.PI) / 180;
      const azimuth: number = change < Math.min(polar, Math.PI - polar)
        ? Math.asin(Math.min(1, Math.sin(change) / Math.sin(polar)))
        : Math.PI;
      if (reading.swing + degrees(change) >
          radius(reading.azimuth, degrees(azimuth))) return false;
      const twistRadius: number = change / (2 * Math.cos(polar / 2));
      return twistRadius < 1 && within(
        alias(reading.twist),
        degrees(2 * Math.asin(twistRadius)),
        limits.twist,
      );
    };
  });
  return (start, end): boolean => checks.every((check): boolean =>
    check(start, end),
  );
}

type ICheck = (start: number, end: number) => boolean;

/** The least radius on an azimuth arc of the engine's piecewise-linear table. */
function prepareRadiusAround(
  frame: IAutoMoviePreparedJointRotationFrame,
): (azimuth: number, extent: number) => number {
  const table: Float64Array = frame.region.table;
  const least: number = Math.min(...table);
  const radius = AutoMovieEngineSwingTwistRange.prepareRadius(frame);
  const step: number = 360 / table.length;
  return (azimuth, extent): number => {
    if (extent >= 180) return least;
    const start: number = azimuth - extent;
    const end: number = azimuth + extent;
    let kept: number = Math.min(radius(start), radius(end));
    for (let i: number = Math.ceil(start / step); i * step <= end; ++i)
      kept = Math.min(kept, table[AutoMovieEngineMath.positiveModulo(i, table.length)]!);
    return kept;
  };
}

function degrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

function within(value: number, travel: number, bounds: IAutoMovieAngleRange): boolean {
  return value - travel >= bounds.min && value + travel <= bounds.max;
}
