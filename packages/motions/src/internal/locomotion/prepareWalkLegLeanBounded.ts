import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkLegLeanGeometry as IGeometry } from "./IWalkLegLeanGeometry";
import { prepareWalkLegLeanGeometry as prepareGeometry } from "./prepareWalkLegLeanGeometry";

/**
 * The shank lean behind a reach screen: bind the body's total leg length and
 * a heading, then compute each hip-to-ankle length once.
 * Parameter body: The body's thigh and shank lengths, metres.
 * Returns: By the heading toward which its knee bends, degrees, for a
 * world-metre hip and ankle, undefined beyond thigh plus shank, else the
 * forward shank lean in degrees.
 */
export function prepareWalkLegLeanBounded(
  body: IAutoMovieMotionHumanBody,
): (
  heading: number,
) => (
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
) => number | undefined {
  const geometry: ReturnType<typeof prepareGeometry> = prepareGeometry(body);
  return (heading: number) => {
    const { span, at }: IGeometry = geometry(heading);
    return (
      hip: IAutoMovieVector3,
      ankle: IAutoMovieVector3,
    ): number | undefined => {
      const d: number = AutoMovieEngineVector3.distance(ankle, hip);
      return d > span ? undefined : at(hip, ankle, d);
    };
  };
}
