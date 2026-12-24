import type {
  IAutoMovieGeometryError,
  IAutoMovieOrientedPlane,
  IAutoMoviePoseSweep,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieSweep,
  IAutoMovieSweepBinding,
  IAutoMovieSweepSpine,
  IAutoMovieSweepSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { blendQuaternionRows } from "../quaternion-rows/blendQuaternionRows";
import {
  multiply,
  normalize,
  rotateVector,
} from "../rotation/quaternion";
import { quaternionFromBasis } from "../rotation/rotationOperations";
import type { IPreparedJointScale } from "../sweep-volume/IPreparedJointScale";
import type { ISettledSweepVolume } from "../sweep-volume/ISettledSweepVolume";
import { measureSweepVolumeChanges } from "../sweep-volume/measureSweepVolumeChanges";
import { missSweepVolume } from "../sweep-volume/missSweepVolume";
import { momentSweepSections } from "../sweep-volume/momentSweepSections";
import { prepareJointScale } from "../sweep-volume/prepareJointScale";
import { prepareSweepVolumeGrid } from "../sweep-volume/prepareSweepVolumeGrid";
import { readSweepVolumeScales } from "../sweep-volume/readSweepVolumeScales";
import { settleVolumeFromUnitTrial } from "../sweep-volume/settleVolumeFromUnitTrial";
import { sumSweepVolume } from "../sweep-volume/sumSweepVolume";
import type { IPoseSweepMotionResult } from "./IPoseSweepMotionResult";
import { compileSweep } from "./compileSweep";
import { compileSweepProfile } from "./compileSweepProfile";
import { createBoneMotion } from "./createBoneMotion";

/**
 * Pose one binding, reusing the network's rigid bone transforms if given.
 *
 * A volume that no scale of the joints keeps is an error beside the sweep with the
 * nearest one.
 */
export function poseBoundSweep(
  props: IAutoMoviePoseSweep.IProps,
  networkMotion?: (joint: string) => IPoseSweepMotionResult,
): IAutoMovieResult<IAutoMovieSweep, IAutoMovieGeometryError> {
  const { sweep, binding }: typeof props = props;
  if (binding.points.length !== sweep.spine.points.length)
    throw new Error("sweep binding needs one joint per spine point");
  if (binding.stations.length !== sweep.stations.length)
    throw new Error("sweep binding needs the joints of every station");
  const motion: (joint: string) => IPoseSweepMotionResult =
    networkMotion ?? createBoneMotion({ rest: props.rest, posed: props.posed });
  // declared end tangents turn with the joints of the first and last points
  function turnTangents(
    t: NonNullable<IAutoMovieSweepSpine["tangents"]>,
  ): NonNullable<IAutoMovieSweepSpine["tangents"]> {
    return {
      ...(t.start === undefined
        ? {}
        : {
            start: rotateVector(motion(binding.points[0]!).rotation, t.start),
          }),
      ...(t.end === undefined
        ? {}
        : {
            end: rotateVector(
              motion(binding.points[binding.points.length - 1]!).rotation,
              t.end,
            ),
          }),
    };
  }
  const rest: IAutoMovieSweepSurface = compileSweep(sweep);
  function turn<Station extends IAutoMovieSweep.IParameterStation>(
    station: Station,
    k: number,
  ): Station {
    const f: IAutoMovieOrientedPlane = rest.frame(station.at);
    const plane: IAutoMovieQuaternion = quaternionFromBasis(f.x, f.y, f.normal);
    const shares: readonly IAutoMovieSweepBinding.IShare[] = binding.stations[k]!;
    const turned: number[] = shares.flatMap(({ joint }): number[] => {
      const q: IAutoMovieQuaternion = normalize(multiply(motion(joint).rotation, plane));
      return [q.x, q.y, q.z, q.w];
    });
    const blended: number[] = [0, 0, 0, 1];
    blendQuaternionRows(turned, shares.map(({ weight }): number => weight), blended, 0);
    return {
      ...station,
      rotation: { x: blended[0]!, y: blended[1]!, z: blended[2]!, w: blended[3]! },
    };
  }
  const posed: IAutoMovieSweep = {
    ...(sweep.correspondence === "parameter"
      ? { ...sweep, stations: sweep.stations.map(turn) }
      : { ...sweep, stations: sweep.stations.map(turn) }),
    spine: {
      points: sweep.spine.points.map(
        (p: IAutoMovieVector3, k: number): IAutoMovieVector3 =>
          motion(binding.points[k]!).apply(p),
      ),
      normal: rotateVector(
        motion(binding.points[0]!).rotation,
        sweep.spine.normal,
      ),
      ...(sweep.spine.tangents === undefined
        ? {}
        : { tangents: turnTangents(sweep.spine.tangents) }),
    },
  };
  const joints: boolean[] = binding.stations.map(({ length }): boolean => length > 1);
  const { volumeDeviation }: typeof props = props;
  if (
    volumeDeviation === undefined ||
    !joints.some((j: boolean): boolean => j)
  )
    return { success: true, value: posed };
  const { steps, directions, moments: restMoments, volume: target } =
    prepareSweepVolumeGrid(rest, volumeDeviation);
  const scales: Float64Array = new Float64Array(steps);
  const { knots, scaleAtKnot }: IPreparedJointScale = prepareJointScale(
    sweep,
    joints,
  );
  function scaleKnots(factor: number): IAutoMovieSweep.IKnot[] {
    return Array.from(
      knots,
      (at: number, k: number): IAutoMovieSweep.IKnot => ({
        at,
        value: scaleAtKnot(k, factor),
      }),
    );
  }

  // Compile the first trial in normal admission order. Only scale changes
  // in later trials, so the posed features, moments and frames stay fixed.
  // Without path-length-dependent features, unscaled section moments match rest.
  const first: IAutoMovieSweepSurface = compileSweep({
    ...posed,
    scale: scaleKnots(1),
  });
  const moments: Float64Array =
    (sweep.features?.length ?? 0) === 0
      ? restMoments
      : momentSweepSections(first, steps, directions);
  readSweepVolumeScales((u: number): number => first.scale(u), scales);
  const changes: Float64Array = measureSweepVolumeChanges(first, steps);
  const unitVolume: number = sumSweepVolume(moments, scales, changes);
  function volume(factor: number): number {
    const scale: (u: number) => number = compileSweepProfile(
      scaleKnots(factor),
      "sweep scale",
    );
    readSweepVolumeScales(scale, scales);
    return sumSweepVolume(moments, scales, changes);
  }
  const found: ISettledSweepVolume = settleVolumeFromUnitTrial(
    target,
    unitVolume,
    volume,
    volumeDeviation,
  );
  const value: IAutoMovieSweep = { ...posed, scale: scaleKnots(found.factor) };
  return found.kept
    ? { success: true, value }
    : {
        success: false,
        value,
        errors: [missSweepVolume("sweep", found.volume / target)],
      };
}
