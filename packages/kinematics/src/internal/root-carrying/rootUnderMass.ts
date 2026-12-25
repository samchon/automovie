import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedMass,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRootCurves } from "../curve-writing/IRootCurves";
import { fitMotion } from "../curve-writing/fitMotion";
import { WORLD } from "../frame-moving/WORLD";
import { readPose } from "../frame-moving/readPose";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { bendsOf } from "../frame-owners/bendsOf";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMassGroup } from "../mass-leading/IMassGroup";
import type { IMassState } from "../mass-leading/IMassState";
import { massAt } from "../mass-leading/massAt";
import { massDuring } from "../mass-leading/massDuring";
import { readMass } from "../mass-leading/readMass";
import { turnRoot } from "./turnRoot";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Place the root of a body so that the common mass of its group goes the way that was found.
 *
 * The joints stay as they are, so the centre keeps its place as the root sees it. The root is
 * the way of the centre less that place, turned as the root is, and its velocity follows from
 * the same sum. Nothing is measured between two seconds.
 *
 * @param pieces The movement from which the mass was read.
 * @param masses The records of this group alone, in order of time.
 * @param isHeld Whether another group holds this one at a second.
 * @returns Its curves in the world over the time of the group that is finished now.
 */
export function rootUnderMass(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  group: IMassGroup,
  masses: readonly IAutoMovieResolvedMass[],
  isHeld: (second: number) => boolean,
): IAutoMovieStagingResult<IRootCurves> {
  const { passes, staging } = timed;
  const { body, phases, until } = group;
  const interval: IAutoMovieMotionInterval = {
    start: phases[0]!.interval.start,
    end: until,
  };
  const turned: ReturnType<typeof turnRoot> = turnRoot(
    timed,
    pieces,
    group,
    isHeld,
  );
  if (!turned.success) return turned;

  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<ReturnType<typeof relativeMotion>> => {
    const record: IAutoMovieResolvedMass = massDuring(
      masses,
      body,
      second,
      side,
    )!;
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: record.bodies,
      second,
      side,
    });
    if (!pose.success) return pose;
    const mass: IAutoMovieStagingResult<IMassState> = massAt(
      passes,
      staging,
      pose.value,
      record.bodies,
    );
    if (!mass.success) return mass;
    const turn: ReturnType<typeof turned.value.read> = turned.value.read(
      second,
      side,
    );
    if (!turn.success) return turn;
    const { root, velocity } = pose.value.bodies.find(
      (one) => one.body === body,
    )!;
    const { place: seen } = relativeMotion(
      { at: root, velocity: velocity! },
      {
        at: {
          position: mass.value.centre,
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        velocity: { linear: mass.value.velocity, angular: NONE },
      },
    );
    const { rotation, angular } = turn.value;
    const outward = ([x, y, z]: Float64Array): IAutoMovieVector3 =>
      AutoMovieGeometryQuaternion.rotateVector(rotation, {
        x: x!,
        y: y!,
        z: z!,
      });
    const arm: IAutoMovieVector3 = outward(seen.values);
    const swing: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.cross(angular, arm),
      AutoMovieGeometryMath.radians(1),
    );
    const { value: centre, rate } = readMass(record, second, side);
    return {
      success: true,
      value: relativeMotion(WORLD, {
        at: {
          position: AutoMovieGeometryVector3.subtract(centre, arm),
          rotation,
        },
        velocity: {
          linear: AutoMovieGeometryVector3.subtract(
            AutoMovieGeometryVector3.subtract(rate, swing),
            outward(seen.rates),
          ),
          angular,
        },
      }),
    };
  };
  return fitMotion({
    interval,
    bends: [
      ...bendsOf(staging, pieces, phases.flatMap(({ bodies }) => bodies)),
      ...masses.flatMap((record) => [record.interval.start, record.interval.end]),
      ...turned.value.bends,
    ],
    read,
    tolerance: staging.staging.tolerance,
    name: `The root of ${staging.bodies[body]!.id}`,
    tell: passes.tell,
  });
}
