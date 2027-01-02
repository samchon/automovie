import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import type { ICurveKnot } from "./ICurveKnot";
import type { IFitProof } from "./IFitProof";
import { boundLaw } from "./boundLaw";
import { cutSeconds } from "./cutSeconds";
import { fitCurve } from "./fitCurve";
import { foldCurve } from "./foldCurve";
import { followTable } from "./followTable";
import type { prepareTablePieces } from "./prepareTablePieces";
import { readKnot } from "./readKnot";

/**
 * Lay a coordinate as the law of its coupling gives it, or give `null` where it changes too fast
 * to be written.
 *
 * Each value is that of the law and each rate that of the law along the way of the leaders.
 * Between them it is written within the tolerance, which the rates of the leaders prove at every
 * second. A table of one round is a line between two of its rows, so it is written piece by piece.
 *
 * @param tolerance Greatest difference of two values of the coordinate that are one.
 * @param shortest Seconds below which nothing is halved any more.
 * @param open Receives both ends of what was written without a proof.
 * @param instants Seconds at which the curve has the value and the rate of the law itself.
 */
export function followLed(
  rig: IAutoMovieResolvedRig,
  { coupling, follower, leaders }: ILedCoordinate,
  { coordinates, still }: Pick<IAutoMovieResolvedPieces, "coordinates" | "still">,
  life: IAutoMovieMotionInterval,
  tolerance: number,
  shortest: number,
  tablePiece: ReturnType<typeof prepareTablePieces> | undefined,
  open: IFitProof["open"],
  instants: readonly number[] = [],
): IAutoMovieStagedCurve | Float64Array | null {
  const curves: readonly (IAutoMovieStagedCurve | null)[] = leaders.map(
    (leader: number) => coordinates[leader]!,
  );
  const values: Float64Array = Float64Array.from(still);
  if (
    life.end <= life.start ||
    curves.every((curve): boolean => curve === null)
  )
    return Float64Array.of(AutoMovieGeometryRigRoomOperations.followerOf(rig, coupling, follower, values)!.value);
  if (coupling.type === "table" && !coupling.repeats) {
    const leader = curves[0]!;
    return foldCurve(followTable(leader, coupling.rows, tolerance, undefined, undefined,
      tablePiece && ((start, duration) => tablePiece(coupling.leader, leader, start, duration))));
  }
  const step: Float64Array = new Float64Array(still.length);
  const valBuf: Float64Array = new Float64Array(1);
  const rateBuf: Float64Array = new Float64Array(1);
  const written: IAutoMovieStagedCurve | string = fitCurve("scalar", (
    second: number,
    side: AutoMovieCompilerSide,
  ): ICurveKnot => {
    // Seen from the left the leaders come from where the time runs back to.
    const sign: 1 | -1 = side === "right" ? 1 : -1;
    for (let slot: number = 0; slot < leaders.length; ++slot) {
      const curve: IAutoMovieStagedCurve | null = curves[slot]!;
      if (curve === null) continue;
      const leader: number = leaders[slot]!;
      readKnot.into(curve, second, side, valBuf, rateBuf);
      values[leader] = valBuf[0]!;
      step[leader] = sign * rateBuf[0]!;
    }
    const { value, slopes }: AutoMovieGeometryRigRoomOperations.IRigFollow = AutoMovieGeometryRigRoomOperations.followerOf(rig, coupling, follower, values, step)!;
    let rate: number = 0;
    for (let i: number = 0; i < slopes.length; ++i) {
      const { leader, falling, growing } = slopes[i]!;
      const st: number = step[leader]!;
      rate += sign * st * (st < 0 ? falling : growing);
    }
    return { second, value: [value], rate: [rate] };
  }, cutSeconds(curves, life, instants), tolerance, shortest, curves.some((curve) => !!curve?.terminal),
  boundLaw(rig, { coupling, follower, leaders }, curves, still, open));
  return typeof written === "string" ? null : foldCurve(written);
}
