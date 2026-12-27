import type { AutoMovieGeometryFrameRuleOperations as Rule } from "@automovie/geometry";

import type { IFrameScene } from "./IFrameScene";

/** Place the frame of a link, which moves as the link does, or give `null` where its body has no place at this moment. */
export function placeLink(
  scene: IFrameScene,
  body: number,
  link: number,
  velocityOnly: boolean = false,
): Rule.IFramePlace | null {
  const swept = scene.links[body] ?? null;
  if (swept === null) return null;
  const [x, y, z, a, b, c, d] = swept.frames.subarray(7 * link, 7 * link + 7);
  if (velocityOnly) {
    const given = swept.velocities?.slice(6 * link, 6 * link + 6) ?? null;
    if (given !== null)
      for (let axis = 3; axis < 6; ++axis)
        given[axis] = given[axis]! * (Math.PI /
        180);
    return {
      at: {
        position: { x: x!, y: y!, z: z! },
        rotation: { x: a!, y: b!, z: c!, w: d! },
      },
      sources: [],
      given,
    };
  }
  const matrix: Float64Array = new Float64Array(36);
  for (let axis: number = 0; axis < 6; ++axis) matrix[7 * axis] = 1;
  return {
    at: {
      position: { x: x!, y: y!, z: z! },
      rotation: { x: a!, y: b!, z: c!, w: d! },
    },
    sources: [{ body, link, matrix }],
    given: new Float64Array(6),
  };
}
