import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The height a leg lets the root stand at over its ankle, with the quiet
 * stance's span.
 */
export function prepareStandRootReach(
  hip: IAutoMovieVector3,
  rested: IAutoMovieVector3,
  quiet: IAutoMovieVector3,
): (
  turned: (local: IAutoMovieVector3) => IAutoMovieVector3,
  foot: IAutoMovieVector3,
) => number {
  const span: number = AutoMovieCoreVector3.distance(
    AutoMovieCoreVector3.add(rested, hip),
    quiet,
  );
  const squared: number = span * span;
  return (turned, foot) => {
    const at: IAutoMovieVector3 = turned(hip);
    const across: number = Math.hypot(at.x - foot.x, at.z - foot.z);
    return (
      foot.y + Math.sqrt(Math.max(0, squared - across * across)) - hip.y
    );
  };
}
