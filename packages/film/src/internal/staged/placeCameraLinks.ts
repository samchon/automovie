import type { IAutoMovieStagedSampleBody } from "@automovie/interface";

import type { ICameraLinks } from "./ICameraLinks";

/**
 * Write the places of all links at one instant, with the balls of the camera at the origin.
 *
 * A body that is absent stays at the origin too, so its pairs are not to be asked.
 */
export function placeCameraLinks(
  { count, first }: ICameraLinks,
  sample: readonly IAutoMovieStagedSampleBody[],
  out: Float64Array,
): void {
  for (let link: number = 0; link < count; ++link)
    out.set([0, 0, 0, 0, 0, 0, 1], 7 * link);
  for (const [number, body] of sample.entries())
    if (body.type === "present") out.set(body.frames, 7 * first[number]!);
}
