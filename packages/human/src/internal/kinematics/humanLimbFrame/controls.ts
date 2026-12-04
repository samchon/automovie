import { AutoMovieEngineSplineCurve } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanLimbFrame, IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { normal } from "./normal";
import { sub } from "./sub";
import { dot } from "./dot";

export function controls(
  sample: IAutoMovieHumanLimbFrame.ISample,
  order: number,
): IAutoMovieHumanLimbFrame.IControlsResult {
  const f: IAutoMovieLoftSectionFrame = sample.frame;
  const n: AutoMovieVector3Tuple = normal(f);
  const local: AutoMovieVector3Tuple[] = sample.ring.map(
    (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
      const d: AutoMovieVector3Tuple = sub(p, f.origin);
      return [dot(d, f.u), dot(d, f.v), dot(d, n)];
    },
  );
  return {
    coefficients: AutoMovieEngineSplineCurve.interpolate(
      local.map((q: AutoMovieVector3Tuple): [number, number] => [q[0], q[1]]),
    ),
    lift: AutoMovieEngineSplineCurve.interpolate(
      local.map((q: AutoMovieVector3Tuple): [number, number] => [q[2], 0]),
    ).slice(0, order),
  };
}
