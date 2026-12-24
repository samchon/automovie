import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";

import { HUMAN_LID_OWNERS } from "../eye-rig/HUMAN_LID_OWNERS";
import { HUMAN_LID_RING } from "../eye-rig/HUMAN_LID_RING";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";

/**
 * Share of the wet lining of a lid at every vertex of a rest skin.
 *
 * The lining behind the lids, the caruncle and the margin next to the eyeball are
 * mucosa under the film of tears. The margin dries toward its front edge, where the
 * lashes stand.
 *
 * @reference Humanoit src/portrait/periocular.js, `wetMargin`, and pigment.js at ab8ca9cf
 *   (MIT): a wet edge that is smoother than the lid and `(1.091, 0.812, 0.83)` of its
 *   colour. Its width is ours, and the blood of the person gives its colour.
 *
 * @param skin Charts of the rest skin, which tell the lids and the place on them.
 */
export function weighHumanLidMargins(
  { coordinates, owners }: Pick<IHumanSkinAppearanceSkin, "coordinates" | "owners">,
): Float32Array {
  const drawn: readonly boolean[] = owners.map((name: string): boolean =>
    HUMAN_LID_OWNERS.has(name),
  );
  return Float32Array.from({ length: coordinates.length / 3 }, (
    _: unknown,
    v: number,
  ): number => {
    if (!drawn[coordinates[3 * v]!]) return 0;
    // The second half of the turn lies inside the lid.
    const turn: number = coordinates[3 * v + 2]! / (2 * Math.PI);
    return turn > 0.5 ? 1 : 1 - U.smoothstepBetween(WET, 1, turn / HUMAN_LID_RING.front);
  });
}

/** ESTIMATE: share of the margin that the film covers whole. */
const WET: number = 0.4;
