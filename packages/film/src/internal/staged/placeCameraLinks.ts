import type { IAutoMovieStagedSampleBody } from "@automovie/interface";

import type { ICameraLinks } from "./ICameraLinks";

/**
 * Write one instant into fresh zeroed storage, with the balls at the origin.
 *
 * A body that is absent stays at the origin too, so its pairs are not to be asked.
 */
export function placeCameraLinks(
  { count, first }: ICameraLinks,
  sample: readonly IAutoMovieStagedSampleBody[],
  out: Float64Array,
): void {
  let link: number = 0;
  for (const [number, body] of sample.entries()) {
    if (body.type !== "present") continue;
    const start: number = first[number]!;
    for (; link < start; ++link) out[7 * link + 6] = 1;
    const { frames } = body;
    out.set(frames, 7 * start);
    link = start + frames.length / 7;
  }
  for (; link < count; ++link) out[7 * link + 6] = 1;
}
