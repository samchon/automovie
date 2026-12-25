import type {
  IAutoMovieDrivenCurve,
  IAutoMovieShapeWeight,
} from "@automovie/interface";

/** The factor of a shape that is the weight of a channel. */
export function weighHumanExpression(
  target: string,
): IAutoMovieShapeWeight.IFactor {
  const curve: IAutoMovieDrivenCurve = {
    points: [
      { source: 0, output: 0 },
      { source: 1, output: 1 },
    ],
  };
  return { coordinate: { of: target }, curve };
}
