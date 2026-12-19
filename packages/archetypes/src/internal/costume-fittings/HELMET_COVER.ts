import type { IAutoMovieModelShapeTube } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";

/**
 * How far round the head each helmet's two courses below the bowl reach, the
 * `upper` one at the eyes and the `lower` one at the mouth, in degrees from `+X`
 * toward the front; `null` goes all the way round.
 *
 * The quarter and half openings are coarse authoring choices, not museum
 * measurements. Sallet 25388 keeps its associated visor
 * (https://www.metmuseum.org/art/collection/search/25388) and close-helmet 26508
 * its own, each with a viewing opening. Armet 23232 lacks its visor
 * (https://www.metmuseum.org/art/collection/search/23232), and no missing part
 * is reconstructed.
 */
export const HELMET_COVER: Readonly<
  Record<
    AutoMovieArchetypeArmour.IKindModels["openHelmet" | "closedHelmet"],
    Readonly<Record<"upper" | "lower", IAutoMovieModelShapeTube.IArc | null>>
  >
> = {
  met26453: { upper: { from: 180, to: 360 }, lower: { from: 180, to: 360 } },
  met23232: { upper: { from: 135, to: 405 }, lower: { from: 135, to: 405 } },
  met25388: { upper: { from: 135, to: 405 }, lower: null },
  met26508: { upper: { from: 135, to: 405 }, lower: null },
};
