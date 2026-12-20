import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type {
  IAutoMovieHumanTrunkKey,
  IAutoMovieHumanTrunkProfileFront,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

/**
 * The profile through the keys.
 *
 * @param keys The column's keys by rising height.
 * @returns The profile.
 */
export function humanTrunkProfileFrontCreate(
  keys: readonly IAutoMovieHumanTrunkKey[],
): IAutoMovieHumanTrunkProfileFront.IProfile {
  // A key whose tape fixes only a girth leaves its front to the wall's own run.
  const marks: [number, number][] = keys
    .filter((k: IAutoMovieHumanTrunkKey): boolean => k.front !== null)
    .map((k: IAutoMovieHumanTrunkKey): [number, number] => [k.y, k.front!]);
  const spline: IAutoMovieNaturalCubicSpline = AutoMovieGeometryNaturalSpline.create(
    marks.map((m: [number, number]): number => m[0]),
    marks.map((m: [number, number]): number => m[1]),
  );

  return {
    at: (y: number): number => AutoMovieGeometryNaturalSpline.evaluate(spline, y),
    marks,
  };
}
