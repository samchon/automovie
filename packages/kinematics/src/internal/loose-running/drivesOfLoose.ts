import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryRigRoomOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieRigStrength,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import { standCurve } from "../curve-writing/standCurve";
import { freedomOf } from "../joint-keeping/freedomOf";
import { releasesAt } from "../joint-keeping/releasesAt";
import type { ITimed } from "../leg-solving/ITimed";
import { joinCoordinates } from "../piece-joining/joinCoordinates";
import type { ILooseRequest } from "./ILooseRequest";

/**
 * Write how released joints work toward the values that the statements give them.
 *
 * Where several changes release one joint, the later one says how firmly. The strength is that of the
 * value and the speed at which the joint is released. A coordinate whose rig states none is as strong
 * as it needs to be, which the simulation tells.
 *
 * @param timed The staging as it was read, in which these joints are led.
 * @param members What moves by itself in all of the interval.
 */
export function drivesOfLoose(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  members: readonly ILooseRequest.IMember[],
  interval: IAutoMovieMotionInterval,
): readonly AutoMoviePhysicsLooseSimulation.IDrive[] {
  const {
    staging,
    schedule: { seconds },
  } = timed;
  return members.flatMap(({ part: { body }, from, joints }) => {
    if (joints === undefined) return [];
    const { rig } = staging.bodies[body]!;
    const releases: ReturnType<typeof releasesAt> = releasesAt(
      timed,
      body,
      interval,
    );
    const { coordinates, still } = joinCoordinates(
      timed,
      pieces,
      body,
      interval,
    );
    return rig.coordinates.flatMap(
      ({ of }, coordinate): readonly AutoMoviePhysicsLooseSimulation.IDrive[] => {
        const toward = joints.includes(of)
          ? releases.filter((one) => one.joints?.includes(of) ?? true).at(-1)
              ?.toward
          : undefined;
        if (toward === undefined) return [];
        const wanted: IAutoMovieStagedCurve =
          coordinates[coordinate] ??
          standCurve("scalar", [still[coordinate]!], interval);
        const [value, rate]: readonly [Float64Array, Float64Array] = [
          new Float64Array(1),
          new Float64Array(1),
        ];
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(
          wanted,
          Math.max(seconds[from]!, wanted.times[0]!),
          "right",
          value,
          rate,
        );
        const strength: IAutoMovieRigStrength | undefined = freedomOf(
          rig,
          coordinate,
        )?.strength;
        const [raising, lowering] = [true, false].map((raises) =>
          strength === undefined
            ? Infinity
            : AutoMovieGeometryRigRoomOperations.strengthOf(
                strength,
                value[0]!,
                rate[0]!,
                raises,
              ),
        ) as [number, number];
        const { stiffness, damping = 0 } = toward;
        return [
          {
            body,
            coordinate,
            during: interval,
            wanted,
            raising,
            lowering,
            yields: stiffness === undefined ? null : { stiffness, damping },
          },
        ];
      },
    );
  });
}
