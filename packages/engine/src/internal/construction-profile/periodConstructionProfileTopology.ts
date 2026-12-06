import type {
  IAutoMovieConstructionProfileLoop,
  IAutoMovieConstructionProfilePiece,
  IAutoMovieConstructionProfileSource,
} from "@automovie/interface";

export function periodConstructionProfileTopology(
  loop: IAutoMovieConstructionProfileLoop,
  piece: IAutoMovieConstructionProfilePiece,
  curve: IAutoMovieConstructionProfileSource.ICurve,
): number | undefined {
  return loop.pieces.length === 1 &&
    curve.period !== undefined &&
    piece.clock[1] === piece.clock[0] + curve.period
    ? 1
    : undefined;
}
