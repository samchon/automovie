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

import { missGeometry } from "../geometry-result/missGeometry";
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
import type { IBoneMotion } from "./IBoneMotion";
import { compileSweepProfile } from "./compileSweepProfile";
import { compileSweepResult } from "./compileSweepResult";
import { createBoneMotion } from "./createBoneMotion";

/**
 * Pose one binding, reusing the network's rigid bone transforms if given.
 *
 * A mismatched binding, an uncompilable rest or posed sweep, or a volume that no
 * scale of the joints keeps is returned as an error beside the posed sweep. A
 * station without bound joints keeps the rotation of the last station that has a
 * frame, and spine warnings from compilation are forwarded.
 */
export function poseBoundSweep(
  props: IAutoMoviePoseSweep.IProps,
  networkMotion?: (joint: string) => IBoneMotion,
): IAutoMovieResult<IAutoMovieSweep, IAutoMovieGeometryError> {
  const { sweep, binding }: typeof props = props;
  const errors: IAutoMovieGeometryError[] = [];
  const warnings: IAutoMovieGeometryError[] = [];
  if (binding.points.length !== sweep.spine.points.length)
    errors.push(
      missGeometry("surface", "sweep binding needs one joint per spine point", {
        path: "$input.binding.points",
        value: binding.points,
      }),
    );
  if (binding.stations.length !== sweep.stations.length)
    errors.push(
      missGeometry(
        "surface",
        "sweep binding needs the joints of every station",
        { path: "$input.binding.stations", value: binding.stations },
      ),
    );
  const motion: (joint: string) => IBoneMotion =
    networkMotion ?? createBoneMotion({ rest: props.rest, posed: props.posed });
  // declared end tangents turn with the joints of the first and last points
  function turnTangents(
    t: NonNullable<IAutoMovieSweepSpine["tangents"]>,
  ): NonNullable<IAutoMovieSweepSpine["tangents"]> {
    const firstJoint: string | undefined = binding.points[0];
    const lastJoint: string | undefined =
      binding.points[sweep.spine.points.length - 1];
    return {
      ...(t.start === undefined
        ? {}
        : {
            start:
              firstJoint === undefined
                ? t.start
                : rotateVector(motion(firstJoint).rotation, t.start),
          }),
      ...(t.end === undefined
        ? {}
        : {
            end:
              lastJoint === undefined
                ? t.end
                : rotateVector(motion(lastJoint).rotation, t.end),
          }),
    };
  }
  const posedSpine: IAutoMovieSweepSpine = {
    points: sweep.spine.points.map(
      (p: IAutoMovieVector3, k: number): IAutoMovieVector3 => {
        const joint: string | undefined = binding.points[k];
        return joint === undefined ? p : motion(joint).apply(p);
      },
    ),
    normal:
      binding.points[0] === undefined
        ? sweep.spine.normal
        : rotateVector(motion(binding.points[0]!).rotation, sweep.spine.normal),
    ...(sweep.spine.tangents === undefined
      ? {}
      : { tangents: turnTangents(sweep.spine.tangents) }),
  };
  function finish(
    value: IAutoMovieSweep,
  ): IAutoMovieResult<IAutoMovieSweep, IAutoMovieGeometryError> {
    const extra = warnings.length === 0 ? {} : { warnings };
    return errors.length === 0
      ? { success: true, value, ...extra }
      : { success: false, value, errors, ...extra };
  }
  const compiledRest = compileSweepResult(sweep);
  if (compiledRest.warnings !== undefined)
    warnings.push(...compiledRest.warnings);
  if (!compiledRest.success) {
    errors.push(...compiledRest.errors);
    return finish({ ...sweep, spine: posedSpine });
  }
  const rest: IAutoMovieSweepSurface = compiledRest.value;
  let lastRotation: IAutoMovieQuaternion | undefined;
  function turn<Station extends IAutoMovieSweep.IParameterStation>(
    station: Station,
    k: number,
  ): Station {
    const shares: readonly IAutoMovieSweepBinding.IShare[] | undefined =
      binding.stations[k];
    if (shares === undefined || shares.length === 0) {
      if (shares !== undefined && shares.length === 0)
        errors.push(
          missGeometry(
            "surface",
            `sweep binding station ${k} needs at least one joint`,
            { path: `$input.binding.stations[${k}]`, value: shares },
          ),
        );
      return lastRotation === undefined
        ? station
        : { ...station, rotation: lastRotation };
    }
    const f: IAutoMovieOrientedPlane = rest.frame(station.at);
    const plane: IAutoMovieQuaternion = quaternionFromBasis(
      f.x,
      f.y,
      f.normal,
    );
    const turned: number[] = shares.flatMap(({ joint }): number[] => {
      const q: IAutoMovieQuaternion = normalize(
        multiply(motion(joint).rotation, plane),
      );
      return [q.x, q.y, q.z, q.w];
    });
    const blended: number[] = [0, 0, 0, 1];
    blendQuaternionRows(
      turned,
      shares.map(({ weight }): number => weight),
      blended,
      0,
    );
    const rotation: IAutoMovieQuaternion = {
      x: blended[0]!,
      y: blended[1]!,
      z: blended[2]!,
      w: blended[3]!,
    };
    lastRotation = rotation;
    return { ...station, rotation };
  }
  const posed: IAutoMovieSweep = {
    ...(sweep.correspondence === "parameter"
      ? { ...sweep, stations: sweep.stations.map(turn) }
      : { ...sweep, stations: sweep.stations.map(turn) }),
    spine: posedSpine,
  };
  const joints: boolean[] = sweep.stations.map(
    (_station, k: number): boolean => (binding.stations[k]?.length ?? 0) > 1,
  );
  const { volumeDeviation }: typeof props = props;
  if (
    volumeDeviation === undefined ||
    !joints.some((j: boolean): boolean => j)
  )
    return finish(posed);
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
  const compiledFirst = compileSweepResult({
    ...posed,
    scale: scaleKnots(1),
  });
  if (compiledFirst.warnings !== undefined)
    warnings.push(...compiledFirst.warnings);
  if (!compiledFirst.success) {
    errors.push(...compiledFirst.errors);
    return finish(posed);
  }
  const first: IAutoMovieSweepSurface = compiledFirst.value;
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
  if (!found.kept)
    errors.push(missSweepVolume("sweep", found.volume / target));
  return finish(value);
}
