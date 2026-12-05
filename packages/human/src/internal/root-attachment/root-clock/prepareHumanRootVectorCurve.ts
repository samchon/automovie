import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieEngineSplineCurve } from "@automovie/engine";


/**
 * The actual new periodic C2 target-control interpolant; it is not an exact
 * source-surface pullback.
 */
export function prepareHumanRootVectorCurve(values: readonly AutoMovieVector3Tuple[]): (clock: number) => AutoMovieVector3Tuple {
  const xy: number[] = AutoMovieEngineSplineCurve.interpolate(
    values.map((point: AutoMovieVector3Tuple): [number, number] => [point[0], point[1]]),
  );
  const zz: number[] = AutoMovieEngineSplineCurve.interpolate(
    values.map((point: AutoMovieVector3Tuple): [number, number] => [point[2], 0]),
  );
  return (c: number): AutoMovieVector3Tuple => {
    const p: ReturnType<typeof AutoMovieEngineSplineCurve.jet> = AutoMovieEngineSplineCurve.jet(
      xy,
      values.length,
      c,
    );
    return [
      p[0],
      p[1],
      AutoMovieEngineSplineCurve.jet(zz, values.length, c)[0],
    ];
  };
}
