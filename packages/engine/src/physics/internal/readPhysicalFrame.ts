import type {
  IAutoMoviePhysicalFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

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
  const bodies: IAutoMoviePhysicalFrame["bodies"] = Object.create(null);
  for (const [at, segments] of bound.segments.entries()) {
    const placed: IAutoMoviePhysicalFrame["bodies"][string] =
      Object.create(null);
    for (const { key: bone, value: body } of segments) {
      const position: IAutoMovieVector3 = { ...body.translation() };
      placed[bone] = {
        position,
        rotation: { ...body.rotation() },
        velocity: {
          ...body.velocityAtPoint(position),
        },
        angularVelocity: { ...body.angvel() },
      };
    }
    bodies[bound.ids[at]!] = placed;
  }
  return { seconds, bodies };
}
