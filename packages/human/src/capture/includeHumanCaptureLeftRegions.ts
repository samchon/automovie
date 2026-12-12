import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IHumanCaptureBodyRegion } from "./IHumanCaptureBodyRegion";

/**
 * Reflect the limb cameras across the sagittal plane.
 *
 * A close-up centred on the other hand can miss an isolated finger
 * completely. Central regions already serve both sides.
 *
 * @param regions Central and right-side views in comparison order.
 * @returns The same groups followed by the matching left-side views.
 */
export function includeHumanCaptureLeftRegions(
  regions: readonly IHumanCaptureBodyRegion[],
): IHumanCaptureBodyRegion[] {
  function opposite(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone {
    return bone.replace(/^right/u, "left") as AutoMovieHumanoidBone;
  }
  const result: IHumanCaptureBodyRegion[] = [...regions];
  for (const region of regions)
    if (region.centre.startsWith("right"))
      result.push({
        name: `left-${region.name}`,
        centre: opposite(region.centre),
        bones: region.bones.map(opposite),
        distance: region.distance,
        views: region.views.map((name: string): string =>
          name.replace(/left|right/gu, (side: string): string => side === "left" ? "right" : "left"),
        ),
      });
  return result;
}
