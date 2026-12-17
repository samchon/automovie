import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareDecodeHumanArm } from "../../arm-placement/prepareDecodeHumanArm";
import { prepareSolveHumanArmShoulder } from "../../arm-placement/prepareSolveHumanArmShoulder";
import { prepareHumanArmBranch } from "../solver/prepareHumanArmBranch";
import type { IHumanArmTrajectoryKnotPosition } from "./IHumanArmTrajectoryKnotPosition";
import type { IHumanArmTrajectoryKnotRates } from "./IHumanArmTrajectoryKnotRates";
import { prepareHumanArmKnotPositions } from "./prepareHumanArmKnotPositions";

/**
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
  const source: readonly (readonly number[])[] = coordinates[arm]!;
  const velocities: number[][] = rates.velocities[arm]!;
  const accelerations: number[][] = rates.accelerations[arm]!;
  const decode: ReturnType<typeof prepareDecodeHumanArm> =
    prepareDecodeHumanArm(setup);
  // A constant meets all six Hermite conditions on every interval only
  // when both derivatives vanish at every knot. Keep negative zero on
  // the polynomial path: Horner addition can change its sign inside a span.
  if (stationary(source, velocities, accelerations)) {
    const held: IAutoMovieMotionHumanArmClearance.IArm = decode(source[0]!);
    return (): IAutoMovieMotionHumanArmClearance.IArm => ({
      upper: [...held.upper],
      lower: [...held.lower],
      hand: [...held.hand],
    });
  }
  const rows: number[][] = source.map((row: readonly number[]): number[] => [
    ...row,
  ]);
  const clock: number[] = [...times];
  const curve: (t: number) => IHumanArmTrajectoryKnotPosition =
    prepareHumanArmKnotPositions(clock)(rows, velocities, accelerations);
  const branch: ReturnType<typeof prepareHumanArmBranch> =
    prepareHumanArmBranch(setup);
  const shoulder: ReturnType<typeof prepareSolveHumanArmShoulder> =
    prepareSolveHumanArmShoulder(setup);
  function stationary(
    positions: readonly (readonly number[])[],
    speed: readonly (readonly number[])[],
    acceleration: readonly (readonly number[])[],
  ): boolean {
    const first: readonly number[] = positions[0]!;
    for (let k: number = 0; k < positions.length; ++k) {
      const row: readonly number[] = positions[k]!;
      for (let j: number = 0; j < row.length; ++j)
        if (
          row[j] !== first[j] || Object.is(row[j], -0) ||
          speed[k]![j] !== 0 || acceleration[k]![j] !== 0
        ) return false;
    }
    return true;
  }
  // The shoulder chart reads only the first three coordinates. A moving
  // elbow or wrist can therefore keep an exactly stationary shoulder.
  function sameShoulder(c: readonly number[], row: readonly number[]): boolean {
    return Object.is(c[0], row[0]) &&
      Object.is(c[1], row[1]) &&
      Object.is(c[2], row[2]);
  }
  // Each knot's shoulder reading, each the nearest the knot before it.
  const known: [number, number, number][] = [];
  rows.forEach((c: readonly number[], i: number): void => {
    if (i > 0 && sameShoulder(c, rows[i - 1]!)) {
      known.push(known[i - 1]!);
      return;
    }
    const turned: IAutoMovieQuaternion = shoulder(c);
    const alone: readonly [number, number, number] = decode(c, turned).upper;
    known.push(
      i === 0
        ? [alone[0], alone[1], alone[2]]
        : branch(turned, alone, known[i - 1]!),
    );
  });
  return (t: number): IAutoMovieMotionHumanArmClearance.IArm => {
    const { knot, coordinates: c }: ReturnType<typeof curve> = curve(t);
    // Compare the evaluated quintic, since equal endpoints with nonzero
    // derivatives may still move in the interior. The chosen branch at an
    // exact match is already at zero angular distance from its reference.
    if (sameShoulder(c, rows[knot]!))
      return {
        upper: [...known[knot]!],
        lower: [c[3]!, c[4]!, c[5]!],
        hand: [c[6]!, c[7]!, c[8]!],
      };
    const turned: IAutoMovieQuaternion = shoulder(c);
    const read: IAutoMovieMotionHumanArmClearance.IArm = decode(c, turned);
    return {
      ...read,
      upper: branch(turned, read.upper, known[knot]!),
    };
  };
}
