import { AutoMovieEngineSplineCurve } from "@automovie/engine";

import type { IHumanRootVectorJet } from "./IHumanRootVectorJet";
import type { V } from "./V";

/*
 * New periodic target clock2, in mm per radian and per squared radian of
 * original target clock.
 */
export function prepareHumanRootVectorJet(
  values: readonly V[],
): (clock: number) => IHumanRootVectorJet {
  const xy: number[] = AutoMovieEngineSplineCurve.interpolate(
    values.map((point: V): [number, number] => [point[0], point[1]]),
  );
  const zz: number[] = AutoMovieEngineSplineCurve.interpolate(
    values.map((point: V): [number, number] => [point[2], 0]),
  );
  return (c: number): { p: V; first: V; second: V } => {
    const a: ReturnType<typeof AutoMovieEngineSplineCurve.jet> = AutoMovieEngineSplineCurve.jet(
      xy,
      values.length,
      c,
    ),
      b: ReturnType<typeof AutoMovieEngineSplineCurve.jet> = AutoMovieEngineSplineCurve.jet(
        zz,
        values.length,
        c,
      );
    return {
      p: [a[0], a[1], b[0]],
      first: [a[2], a[3], b[2]],
      second: [a[4], a[5], b[4]],
    };
  };
}
