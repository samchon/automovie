import {
  AutoMovieEngineSolidVector,
  AutoMovieEngineSplineCurve,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLimbFrame,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { humanLimbFrameNormal } from "./humanLimbFrameNormal";

/** Spline controls and lift of a ring in its frame. */
export function humanLimbFrameControls(
  sample: IAutoMovieHumanLimbFrame.ISample,
  order: number,
): IAutoMovieHumanLimbFrame.IControlsResult {
  const f: IAutoMovieLoftSectionFrame = sample.frame;
  const n: AutoMovieVector3Tuple = humanLimbFrameNormal(f);
  const local: AutoMovieVector3Tuple[] = sample.ring.map(
    (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
      const d: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
        p,
        f.origin,
      );
      return [
        AutoMovieEngineSolidVector.dot(d, f.u),
        AutoMovieEngineSolidVector.dot(d, f.v),
        AutoMovieEngineSolidVector.dot(d, n),
      ];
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
