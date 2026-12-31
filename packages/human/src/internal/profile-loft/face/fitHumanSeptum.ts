import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IHumanNasalSection } from "./IHumanNasalSection";
import type { IHumanNose } from "./IHumanNose";

/**
 * Carry the septum out to the two medial walls of the vestibule.
 * The columella and septum share one solid. A wider cheek or a
 * translated drop can leave a gap beside the nominal septal oval.
 * Draw the two returns independently before projecting the oval.
 */
export function fitHumanSeptum(
  { nostril: { ahead, left }, septum }: IHumanNose,
  section: IHumanNasalSection,
  first: readonly AutoMovieVector2Tuple[],
  second: readonly AutoMovieVector2Tuple[],
): IHumanNasalSection {
  const at = section.level - ahead;
  const width = section.profile[0]![0];
  const flare = width - septum;
  const extension = (rim: readonly AutoMovieVector2Tuple[]): number => {
    // Take the first interval reached from the median plane. Spanning
    // an entire concave opening would also fill its lateral recess.
    let near = Infinity;
    let far = Infinity;
    let [a, x] = rim.at(-1)!;
    for (const [b, y] of rim) {
      if ((a <= at) !== (b <= at)) {
        const side = left + x + (at - a) * (y - x) / (b - a);
        if (side < near) {
          far = near;
          near = side;
        } else if (side < far) far = side;
      }
      a = b;
      x = y;
    }
    if (!(far < Infinity && far > near && flare > 0)) return 0;
    // Bury the return by the original flare, at most halfway across
    // this lumen. Release it continuously at a grazing section.
    const room = (far - near) / 2;
    const overlap = Math.min(flare, room);
    return AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, flare, room) * Math.max(0, near + overlap - width);
  };
  const positive = extension(first);
  const negative = first === second ? positive : extension(second);
  if (positive === 0 && negative === 0) return section;
  return {
    level: section.level,
    profile: section.profile.map(([x, out]): AutoMovieVector2Tuple => {
      // Keep both median contacts and their tangents. The derivative
      // in x stays positive even for a one-sided extension.
      const u = x / width;
      return [x + (x > 0 ? positive : negative) * u * u * u, out];
    }),
  };
}
