import type { IAutoMovieRigMaterial } from "@automovie/interface";

/**
 * Quadruped rig contact materials carrying measured surface friction alongside
 * the common acoustic constants (`COMMON_MATERIALS.skin` and `.hoof`):
 * - `skin`: 0.62 mean ridged-skin friction (Zhang & Mak 1999, matching
 *   `packages/human/src/internal/figure-rig/figureRig.ts`), used as a
 *   cross-species proxy for pawed and cloven-foot skin contacts.
 * - `hoof`: 0.65 unshod equine hoof friction on dry hard ground (midpoint of
 *   the 0.6–0.7 tarmac / 0.5–0.8 hard-surface range in Vos & Riemersma 2006
 *   and Pardoe et al. 2001), keeping the Bonney 2024 / Meyers keratin acoustic
 *   constants from `COMMON_MATERIALS.hoof`.
 *
 * @reference Zhang and Mak, "In vivo friction properties of human skin",
 *   Prosthetics and Orthotics International 23(2), 1999, 135-141.
 * @reference Vos and Riemersma, "Determination of coefficient of friction
 *   between the equine foot and different ground surfaces: an in vitro study",
 *   Equine and Comparative Exercise Physiology 3(4), 2006, 207-214.
 */
export const QUADRUPED_MATERIALS: readonly IAutoMovieRigMaterial[] = [
  { id: "skin", friction: 0.62, acoustic: "soft" },
  {
    id: "hoof",
    friction: 0.65,
    acoustic: {
      type: "substance",
      youngsModulus: 4e8,
      density: 1300,
      lossFactor: 0.01,
      contactSeconds: 0.002,
    },
  },
];
