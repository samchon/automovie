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
import { releaseWindows } from "./releaseWindows";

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
  return members.flatMap((member) => {
    const { part: { body }, from, joints } = member;
    if (joints === undefined) return [];
    const { rig } = staging.bodies[body]!;
    const windows = releaseWindows(timed, [member], interval)
      .map((during) => ({ during, releases: releasesAt(timed, body, during) }));
    const { coordinates, still } = joinCoordinates(
      timed,
      pieces,
      body,
      interval,
    );
    return rig.coordinates.flatMap(
      (
        { of },
        coordinate,
      ): readonly AutoMoviePhysicsLooseSimulation.IDrive[] => {
        if (!joints.includes(of)) return [];
        const targets = windows.flatMap(({ during, releases }) => {
          const toward = releases.filter((one) => one.joints?.includes(of) ?? true).at(-1)?.toward;
          return toward === undefined ? [] : [{ during, toward }];
        });
        if (!targets.length) return [];
        const wanted: IAutoMovieStagedCurve =
          coordinates[coordinate] ??
          standCurve("scalar", [still[coordinate]!], interval);
        const [value, rate]: readonly [Float64Array, Float64Array] = [
          new Float64Array(1),
          new Float64Array(1),
        ];
        const release = seconds[from]!;
        const source = pieces.find((one) => one.body === body &&
          one.interval.start <= release && release < one.interval.end);
        const initial = source === undefined ? wanted : source.coordinates[coordinate];
        if (initial === null || initial === undefined)
          value[0] = source!.still[coordinate]!;
        else AutoMovieGeometryCubicPieceOperations.readStagedCurve(
          initial,
          Math.max(release, initial.times[0]!),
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
        return targets.map(({ during, toward: { stiffness, damping = 0 } }) => ({
          body,
          coordinate,
          during,
          wanted,
          raising,
          lowering,
          yields: stiffness === undefined ? null : { stiffness, damping },
        }));
      },
    );
  });
}
