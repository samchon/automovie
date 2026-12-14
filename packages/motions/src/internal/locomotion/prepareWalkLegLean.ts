import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkLegLeanGeometry as IGeometry } from "./IWalkLegLeanGeometry";
import { prepareWalkLegLeanGeometry as prepareGeometry } from "./prepareWalkLegLeanGeometry";

/**
 * Prepare the measured two-bone geometry of a stepping shank.
 * Parameter body: The fixed body's thigh and shank lengths, metres.
 * Returns: By the fixed heading toward which its knee bends, degrees, the
 * forward shank lean, degrees, for each world-metre hip and ankle.
 */
export function prepareWalkLegLean(
  body: IAutoMovieMotionHumanBody,
  smooth: boolean = false,
): (
  heading: number,
) => (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number {
  const geometry: ReturnType<typeof prepareGeometry> = prepareGeometry(
    body,
    smooth,
  );
  return (heading: number) => {
    const { at }: IGeometry = geometry(heading);
    return (hip: IAutoMovieVector3, ankle: IAutoMovieVector3): number =>
      at(hip, ankle, AutoMovieEngineVector3.distance(ankle, hip));
  };
}
