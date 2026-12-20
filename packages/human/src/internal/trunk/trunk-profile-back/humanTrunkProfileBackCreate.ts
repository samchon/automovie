import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type {
  IAutoMovieHumanTrunkKey,
  IAutoMovieHumanTrunkProfileBack,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

/**
 * The profile through the keys.
 *
 * @param keys The column's keys by rising height.
 * @returns The profile.
 */
export function humanTrunkProfileBackCreate(
  keys: readonly IAutoMovieHumanTrunkKey[],
): IAutoMovieHumanTrunkProfileBack.IProfile {
  const used: IAutoMovieHumanTrunkKey[] = keys.filter(
    (k: IAutoMovieHumanTrunkKey): boolean => k.back !== null,
  );
  const spline: IAutoMovieNaturalCubicSpline = AutoMovieGeometryNaturalSpline.create(
    used.map((k: IAutoMovieHumanTrunkKey): number => k.y),
    used.map((k: IAutoMovieHumanTrunkKey): number => k.back!),
  );

  return {
    at: (y: number): number => AutoMovieGeometryNaturalSpline.evaluate(spline, y),
    marks: used.map((k: IAutoMovieHumanTrunkKey): [number, number] => [
      k.y,
      k.back!,
    ]),
  };
}
