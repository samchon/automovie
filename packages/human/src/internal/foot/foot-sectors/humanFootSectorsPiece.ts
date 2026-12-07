import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanFootSectors,
} from "@automovie/interface";

/** A piece read by its arclength. */
export function humanFootSectorsPiece(
  points: AutoMovieVector2Tuple[],
): IAutoMovieHumanFootSectors.IPiece {
  const lengths: number[] = [0];
  for (let i: number = 1; i < points.length; i++)
    lengths.push(
      lengths[i - 1]! +
        Math.hypot(
          points[i]![0] - points[i - 1]![0],
          points[i]![1] - points[i - 1]![1],
        ),
    );
  return { points, lengths };
}
