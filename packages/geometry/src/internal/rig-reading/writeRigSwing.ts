import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigCouplingSwing,
} from "@automovie/interface";

/**
 * Write what follows the swing of a ball, as if it always binds.
 *
 * @param ball Number of the coordinate `x` of the ball.
 */
export function writeRigSwing(
  { from, rows }: IAutoMovieRigCouplingSwing,
  ball: number,
  follower: number,
): IAutoMovieResolvedRig.ISwing {
  return {
    type: "swing",
    ball,
    from,
    follower,
    rows: Float64Array.from(
      rows.flatMap((row): readonly number[] => [row.angle, row.follower]),
    ),
  };
}
