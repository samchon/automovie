import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IHumanArmTrajectoryKnotRates } from "./IHumanArmTrajectoryKnotRates";
import type { IHumanArmTrajectoryKnotPosition } from "./IHumanArmTrajectoryKnotPosition";
import { prepareHumanArmKnotPositions } from "./prepareHumanArmKnotPositions";
import { prepareDecodeHumanArm } from "../../../posture/internal/prepareDecodeHumanArm";
import { prepareHumanArmBranch } from "../solver/prepareHumanArmBranch";
import { prepareSolveHumanArmShoulder } from "../../../posture/internal/prepareSolveHumanArmShoulder";

/*
 * One arm's reader of a trajectory's knots: the arm at any second, the knots'
 * C² quintic Hermite interpolant (`prepareHumanArmKnotPositions`) as
 * clinical triples. It owns only the playback's inputs, so a returned reader
 * keeps none of the problem, the contexts or the readings it was solved with.
 *
 * The shoulder's triple is read on one reading along the whole trajectory
 * (`HumanArmBranch`): the first knot's is decoded alone, each later knot's is
 * the reading nearest the knot before it, and a second between two knots is
 * read nearest the knot it follows. Decoded alone, two neighbouring seconds
 * could name their rotations on different readings, and the display clamped one
 * of them to another rotation (a 104.78 mm jump of the elbow).
 * Parameter setups: Each arm's setup.
 * Parameter times: The knots' seconds, ascending.
 * Parameter coordinates: Each arm's coordinates at each knot.
 * Parameter arm: The arm's index.
 * Parameter rates: The bounded per-knot velocities and accelerations used by
 * admission. Each quintic meets both knots' position and rates.
 * Returns: The arm at a second of the span, held at the first and the last knot
 * outside it.
 */
export function prepareHumanArmTrajectoryPlayback(
  setups: readonly IAutoMovieMotionHumanArmGeometry.ISetup[],
  times: readonly number[],
  coordinates: readonly (readonly (readonly number[])[])[],
  arm: number,
  rates: IHumanArmTrajectoryKnotRates,
): (t: number) => IAutoMovieMotionHumanArmClearance.IArm {
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = setups[arm]!;
  const rows: number[][] = coordinates[arm]!.map(
    (row: readonly number[]): number[] => [...row],
  );
  const clock: number[] = [...times];
  const curve: (t: number) => IHumanArmTrajectoryKnotPosition =
    prepareHumanArmKnotPositions(clock)(
      rows,
      rates.velocities[arm]!,
      rates.accelerations[arm]!,
    );
  const decode: ReturnType<typeof prepareDecodeHumanArm> =
    prepareDecodeHumanArm(setup);
  const branch: ReturnType<typeof prepareHumanArmBranch> =
    prepareHumanArmBranch(setup);
  const shoulder: ReturnType<typeof prepareSolveHumanArmShoulder> =
    prepareSolveHumanArmShoulder(setup);
  // Each knot's shoulder reading, each the nearest the knot before it.
  const known: [number, number, number][] = [];
  rows.forEach((c: readonly number[], i: number): void => {
    const turned: IAutoMovieQuaternion = shoulder(c);
    const alone: readonly [number, number, number] = decode(c, turned).upper;
    known.push(
      i === 0
        ? [alone[0], alone[1], alone[2]]
        : branch(turned, alone, known[i - 1]!),
    );
  });
  const last: number = known.length - 1;
  return (t: number): IAutoMovieMotionHumanArmClearance.IArm => {
    const { knot, coordinates: c }: ReturnType<typeof curve> = curve(t);
    const turned: IAutoMovieQuaternion = shoulder(c);
    const read: IAutoMovieMotionHumanArmClearance.IArm = decode(c, turned);
    if (last < 0) return read;
    return {
      ...read,
      upper: branch(turned, read.upper, known[Math.min(knot, last)]!),
    };
  };
}
