import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";

/**
 * How far round the head each helmet's two courses below the bowl reach, the
 * `upper` one at the eyes and the `lower` one at the mouth, and the latitudes
 * of its visor, if it has one.
 *
 * All of it is an estimate: the records measure no opening. Sallet 25388 and
 * close-helmet 26508 are drawn with their visors and armet 23232 without one.
 * Each visor ends above its helmet's rim and behind its greatest depth.
 */
export const HELMET_COVER: Readonly<
  Record<
    AutoMovieArchetypeArmour.IKindModels["openHelmet" | "closedHelmet"],
    AutoMovieArchetypeArmour.ICover
  >
> = {
  met26453: { upper: { from: 180, to: 360 }, lower: { from: 180, to: 360 } },
  met23232: { upper: { from: 135, to: 405 }, lower: { from: 135, to: 405 } },
  met25388: {
    upper: { from: 135, to: 405 },
    lower: { from: 135, to: 405 },
    visor: { from: -32, to: -20 },
  },
  met26508: {
    upper: { from: 135, to: 405 },
    lower: { from: 135, to: 405 },
    visor: { from: -41, to: -22.5 },
  },
};
