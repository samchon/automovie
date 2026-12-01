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
 * Copy display state without retaining solver bodies or changing solver order.
 */
export function readPhysicalFrame(
  bound: IAutoMovieEnginePhysicalBinding,
  seconds: number,
): IAutoMoviePhysicalFrame {
  const bodies: IAutoMoviePhysicalFrame["bodies"] = Object.fromEntries(
    bound.segments.map(
      (
        segments: readonly AutoMovieEngineXpbdBody[],
        at: number,
      ): [string, IAutoMoviePhysicalFrame["bodies"][string]] => [
        bound.ids[at]!,
        Object.fromEntries(
          segments.map((rigid: AutoMovieEngineXpbdBody, segment: number) => [
            bound.bones[at]![segment]!,
            read(rigid),
          ]),
        ),
      ],
    ),
  );
  return { seconds, bodies };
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
