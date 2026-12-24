import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseLaying } from "../../services/AutoMovieKinematicsBaseLaying";
import type { IBaseTrack } from "./IBaseTrack";
import type { IBodyBases } from "./IBodyBases";
import { coordinateFreedom } from "./coordinateFreedom";
import { coordinateTolerance } from "./coordinateTolerance";
import { knotCurve } from "./knotCurve";
import { layTrack } from "./layTrack";
import { readBases } from "./readBases";
import { readKnot } from "./readKnot";
import { standingFrame } from "./standingFrame";
import { statedStart } from "./statedStart";

/** Lay the bases of every body by itself, with all that is refused of any of them. */
export function layBases({
  staging,
  schedule,
  carried,
}: AutoMovieKinematicsBaseLaying.IProps): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  const pieces: IAutoMovieResolvedPieces[] = [];
  const errors: (IAutoMovieStagingResult<never> & { success: false })["errors"][number][] = [];
  for (const [body, { rig, start, from, to }] of staging.bodies.entries()) {
    const end: number = schedule.seconds[1]!;
    const second = (moment: number): number => (Number.isNaN(schedule.seconds[moment]!) ? end : schedule.seconds[moment]!);
    const life: IAutoMovieMotionInterval = { start: second(from), end: second(to) };
    const way: IAutoMovieResolvedPieces | undefined = carried.find((one: IAutoMovieResolvedPieces): boolean => one.body === body);
    const read: IAutoMovieStagingResult<IBodyBases> = readBases(staging, schedule, body, way !== undefined);
    if (!read.success) {
      errors.push(...read.errors);
      continue;
    }
    const bases: IBodyBases = read.value;

    const still: Float64Array = Float64Array.from(rig.coordinates, (one, index: number): number => start?.values[index] ?? one.rest);
    const coordinates: (IAutoMovieStagedCurve | null)[] = rig.coordinates.map((one, index: number): IAutoMovieStagedCurve | null => {
      const stated = statedStart(staging, body, index);
      const laid = layTrack({
        name: `${staging.bodies[body]!.id} ${one.of}${one.axis === null ? "" : ` ${one.axis}`}`,
        kind: "scalar",
        life,
        value: stated.value ? [start!.values[index]!] : null,
        rate: stated.rate ? [start!.rates[index]!] : null,
        acceleration: coordinateFreedom(rig, index)?.acceleration ?? null,
        tolerance: coordinateTolerance(rig, index, staging.staging.tolerance),
        uses: bases.coordinates[index]!,
      });
      if (!laid.success) {
        errors.push(...laid.errors);
        return null;
      }
      if (laid.value === null) return null;
      if (laid.value instanceof Float64Array) {
        still[index] = laid.value[0]!;
        return null;
      }
      still[index] = readKnot(laid.value, life.start, "right").value[0]!;
      return laid.value;
    });

    const roots: (IAutoMovieStagedCurve | null)[] = rootTracks(staging, body, life, bases).map((track: IBaseTrack): IAutoMovieStagedCurve | null => {
      if (track.uses.length === 0) return null;
      const laid = layTrack(track);
      if (!laid.success) errors.push(...laid.errors);
      if (!laid.success || laid.value === null) return null;
      if (!(laid.value instanceof Float64Array)) return laid.value;
      const value: number[] = Array.from(laid.value);
      const rate: number[] = value.map((): number => 0);
      return knotCurve(track.kind, [
        { second: life.start, value, rate },
        { second: life.end > life.start ? life.end : life.start + 1, value, rate },
      ]);
    });
    pieces.push({
      body,
      interval: life,
      holder: roots[0] === null ? (way?.holder ?? -1) : -1,
      place: roots[0] ?? way?.place ?? null,
      attitude: roots[1] ?? way?.attitude ?? null,
      coordinates,
      still,
    });
  }
  return errors.length > 0 ? { success: false, value: null, errors } : { success: true, value: pieces };
}

/** The place and the attitude of a root with the state in which it begins. */
function rootTracks(
  staging: IAutoMovieResolvedStaging,
  body: number,
  life: IAutoMovieMotionInterval,
  { place, attitude }: IBodyBases,
): readonly [IBaseTrack, IBaseTrack] {
  const { id, start } = staging.bodies[body]!;
  const parent: IAutoMovieRigidTransform | null = start === null ? null : standingFrame(staging, start.in);
  const begin: IAutoMovieRigidTransform | null =
    start === null || parent === null ? null : AutoMovieGeometryRigidTransform.prepareCompose(parent)(start.place);
  const { distance, angle } = staging.staging.tolerance;
  const linear = start?.velocity?.linear;
  const angular = start?.velocity?.angular;
  // The four numbers change by half of the turning speed times themselves.
  const half: number = Math.PI / 360;
  const turning =
    begin === null || angular === undefined
      ? null
      : AutoMovieGeometryQuaternion.multiply({ x: half * angular.x, y: half * angular.y, z: half * angular.z, w: 0 }, begin.rotation);
  return [
    {
      name: `the place of ${id}`,
      kind: "place",
      life,
      value: begin === null ? null : [begin.position.x, begin.position.y, begin.position.z],
      rate: linear === undefined ? null : [linear.x, linear.y, linear.z],
      acceleration: null,
      tolerance: distance,
      uses: place,
    },
    {
      name: `the attitude of ${id}`,
      kind: "attitude",
      life,
      value: begin === null ? null : [begin.rotation.x, begin.rotation.y, begin.rotation.z, begin.rotation.w],
      rate: turning === null ? null : [turning.x, turning.y, turning.z, turning.w],
      acceleration: null,
      // The four numbers of two attitudes are half of the angle between them apart.
      tolerance: half * angle,
      uses: attitude,
    },
  ];
}
