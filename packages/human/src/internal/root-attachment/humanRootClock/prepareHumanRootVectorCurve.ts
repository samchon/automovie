import { AutoMovieEngineSplineCurve } from "@automovie/engine";

import type { V } from "./V";

/*
 * The actual new periodic C2 target-control interpolant; it is not an exact
 * source-surface pullback.
 */
export function prepareHumanRootVectorCurve(values: readonly V[]): (clock: number) => V {
  const xy: number[] = AutoMovieEngineSplineCurve.interpolate(
    values.map((point: V): [number, number] => [point[0], point[1]]),
  );
  const zz: number[] = AutoMovieEngineSplineCurve.interpolate(
    values.map((point: V): [number, number] => [point[2], 0]),
  );
  return (c: number): V => {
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
