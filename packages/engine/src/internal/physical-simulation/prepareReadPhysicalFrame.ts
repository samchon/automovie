import type {
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalSegmentState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../../physics/IAutoMovieEnginePhysicalBinding";

/*
 * Prepare a bound world's frames, each a copy of the display state at its second
 * without retaining solver bodies or changing solver order.
 */
export function prepareReadPhysicalFrame(
  bound: IAutoMovieEnginePhysicalBinding,
): (t: number) => IAutoMoviePhysicalFrame {
  return (t: number): IAutoMoviePhysicalFrame => {
    const bodies: IAutoMoviePhysicalFrame["bodies"] = Object.fromEntries(
      bound.segments.map((segments, at) => [
        bound.ids[at]!,
        Object.fromEntries(
          segments.map(
            (rigid, segment) => [bound.bones[at]![segment]!, read(rigid)] as const,
          ),
        ),
      ] as const),
    );
    return { time: t, bodies };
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
