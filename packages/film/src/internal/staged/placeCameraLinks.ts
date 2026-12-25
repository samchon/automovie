import type {
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICameraLinks } from "./ICameraLinks";

/**
 * Write the places of all links for one pose of the camera.
 *
 * A body that is absent stays at the origin, so its pairs are not to be asked.
 */
export function placeCameraLinks(
  { camera, sight, bodies, first }: ICameraLinks,
  eye: IAutoMovieVector3,
  sample: readonly IAutoMovieStagedSampleBody[],
  out: Float64Array,
): void {
  for (let link: number = 0; link < bodies.links.length; ++link)
    out.set([0, 0, 0, 0, 0, 0, 1], 7 * link);
  for (const ball of [camera, sight]) out.set([eye.x, eye.y, eye.z], 7 * ball);
  for (const [number, body] of sample.entries())
    if (body.type === "present") out.set(body.frames, 7 * first[number]!);
}
