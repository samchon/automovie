import type { IAutoMovieMotionInterval, IAutoMovieResolvedFrame, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsFrameVariation } from "../../services/AutoMovieKinematicsFrameVariation";
import type { ICurveStretch } from "./ICurveStretch";
import type { IFrameRates } from "./IFrameRates";
import { attitudeVariation } from "./attitudeVariation";
import { curveStretch } from "./curveStretch";
import { curveVariation } from "./curveVariation";
import { frameLeaves } from "./frameLeaves";
import { frameRates } from "./frameRates";
import { viewOrigin } from "./viewOrigin";
import { viewRates } from "./viewRates";

/**
 * Bound where a frame has to be, as it is seen from the frame in which that is stated, or
 * say what is missing.
 */
export function wantedVariation(
  { staging, pieces }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "pieces">,
  relations: readonly AutoMovieKinematicsFrameReading.IRelation[],
  { place, attitude }: AutoMovieKinematicsBaseChecking.IWanted,
  seen: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
): AutoMovieKinematicsFrameVariation.IVariation | string {
  const from: IAutoMovieVector3 | string = viewOrigin(staging, pieces, frameLeaves(staging, relations, seen)[0], interval);
  if (typeof from === "string") return from;
  const other: IFrameRates | string = frameRates({ staging, pieces, interval, relations, common: 0, from }, seen);
  if (typeof other === "string") return other;

  const there: ICurveStretch | null = place === null ? { coefficients: new Float64Array(12), seconds: 0 } : curveStretch(place, interval);
  const turned: ICurveStretch | null = attitude === null ? null : curveStretch(attitude, interval);
  if (there === null || (attitude !== null && turned === null)) return "The wanted place passes from one piece of its curve into the next one inside the interval.";
  const coefficients: Float64Array = there.coefficients.slice();
  [from.x, from.y, from.z].forEach((value: number, axis: number): void => {
    coefficients[4 * axis]! -= value;
  });
  return viewRates(other, {
    place: curveVariation({ coefficients, seconds: there.seconds }),
    turn: turned === null ? Float64Array.of(1, 0, 0, 0, 0) : attitudeVariation(turned),
  });
}
