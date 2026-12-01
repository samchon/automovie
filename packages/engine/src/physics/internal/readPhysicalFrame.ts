import type {
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalSegmentState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../IAutoMovieEnginePhysicalBinding";

/*
 * Prepare a bound world's frames, each a copy of the display state at its second
 * without retaining solver bodies or changing solver order.
 */
export function prepareReadPhysicalFrame(
  bound: IAutoMovieEnginePhysicalBinding,
): (t: number) => IAutoMoviePhysicalFrame {
  return (t: number): IAutoMoviePhysicalFrame => {
    const bodies: IAutoMoviePhysicalFrame["bodies"] = {};
    for (const [at, segments] of bound.segments.entries()) {
      const placed: IAutoMoviePhysicalFrame["bodies"][string] = {};
      for (const [segment, rigid] of segments.entries())
        placed[bound.bones[at]![segment]!] = read(rigid);
      bodies[bound.ids[at]!] = placed;
    }
    return { seconds: t, bodies };
  };
}

/*
 * One segment's state.
 */
function read(
  body: AutoMovieEngineXpbdBody,
): IAutoMoviePhysicalSegmentState {
  const position: IAutoMovieVector3 = { ...body.translation() };
  return {
    position,
    rotation: { ...body.rotation() },
    velocity: { ...body.velocityAtPoint(position) },
    angularVelocity: { ...body.angvel() },
  };
}
