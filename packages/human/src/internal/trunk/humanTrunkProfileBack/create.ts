import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieHumanTrunkKey, IAutoMovieHumanTrunkProfileBack, IAutoMovieNaturalCubicSpline } from "@automovie/interface";

export function create(
  keys: readonly IAutoMovieHumanTrunkKey[],
): IAutoMovieHumanTrunkProfileBack.IProfile {
  const used: IAutoMovieHumanTrunkKey[] = keys.filter(
    (k: IAutoMovieHumanTrunkKey): boolean => k.back !== null,
  );
  const spline: IAutoMovieNaturalCubicSpline = AutoMovieEngineNaturalSpline.create(
    used.map((k: IAutoMovieHumanTrunkKey): number => k.y),
    used.map((k: IAutoMovieHumanTrunkKey): number => k.back!),
  );

  return {
    at: (y: number): number =>
      AutoMovieEngineNaturalSpline.evaluate(spline, y),
    marks: used.map((k: IAutoMovieHumanTrunkKey): [number, number] => [
      k.y,
      k.back!,
    ]),
  };
}
