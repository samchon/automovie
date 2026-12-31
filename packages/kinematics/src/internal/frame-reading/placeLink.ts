import type { AutoMovieGeometryFrameRuleOperations } from "@automovie/geometry";

import type { IFrameScene } from "./IFrameScene";

const RADIAN: number = Math.PI / 180;

/** Place the frame of a link, which moves as the link does, or give `null` where its body has no place at this moment. */
export function placeLink(
  scene: IFrameScene,
  body: number,
  link: number,
  velocityOnly: boolean = false,
): AutoMovieGeometryFrameRuleOperations.IFramePlace | null {
  const swept = scene.links[body] ?? null;
  if (swept === null) return null;
  const frames: Float64Array = swept.frames;
  const fAt: number = 7 * link;
  const at = {
    position: { x: frames[fAt]!, y: frames[fAt + 1]!, z: frames[fAt + 2]! },
    rotation: { x: frames[fAt + 3]!, y: frames[fAt + 4]!, z: frames[fAt + 5]!, w: frames[fAt + 6]! },
  };
  if (velocityOnly) {
    const velocities = swept.velocities;
    let given: Float64Array | null = null;
    if (velocities !== null) {
      const vAt: number = 6 * link;
      given = new Float64Array(6);
      given[0] = velocities[vAt]!;
      given[1] = velocities[vAt + 1]!;
      given[2] = velocities[vAt + 2]!;
      given[3] = velocities[vAt + 3]! * RADIAN;
      given[4] = velocities[vAt + 4]! * RADIAN;
      given[5] = velocities[vAt + 5]! * RADIAN;
    }
    return { at, sources: [], given };
  }
  const matrix: Float64Array = new Float64Array(36);
  for (let axis: number = 0; axis < 6; ++axis) matrix[7 * axis] = 1;
  return {
    at,
    sources: [{ body, link, matrix }],
    given: new Float64Array(6),
  };
}
