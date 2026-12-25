import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";

/**
 * One layout of each kind for display and for callers without a measured
 * specimen. A maker's figures give the compact's diameter and thickness, the
 * brush's whole length and mass and the mascara's diameter and whole length.
 * How the brush divides into handle, ferrule and bristles, how the mascara
 * divides into tube and cap, and every other figure are estimates that an
 * author can state over.
 *
 * @reference APG Packaging, ABS, Round Single Pan Compact with Mirror,
 *   APG-400090,
 *   https://apackaginggroup.com/collections/compacts/products/abs-round-single-pan-compact-with-mirror:
 *   height by diameter 22.8 x 82 mm, taken unchanged.
 * @reference Sigma Beauty, F30 Large Powder Brush,
 *   https://sigmabeauty.com/products/f30-large-powder-chrome: 205 mm long and
 *   49.5 g; `handleLength`, `ferruleLength` and `bristleLength` add up to it.
 * @reference Choebe, Slim PETG Mascara Tube PH120A2,
 *   https://www.choebe.com/slim-petg-mascara-tube-ofc-nfc-cosmetic-container-with-abs-cap-product/:
 *   18 mm in diameter and 107.5 mm high; `tubeLength` and `capLength` add up to
 *   it.
 */
export const MAKEUP_ITEM_REFERENCE: AutoMovieArchetypeMakeupItem.IReference = {
  compactMirror: { diameter: 0.082, thickness: 0.0228, mass: 0.09 },
  makeupBrush: {
    handleLength: 0.133,
    handleDiameter: 0.012,
    ferruleLength: 0.027,
    ferruleDiameter: 0.012,
    bristleLength: 0.045,
    bristleDiameter: 0.03,
    mass: 0.0495,
  },
  mascaraTube: {
    tubeLength: 0.0725,
    tubeDiameter: 0.018,
    wallThickness: 0.0018,
    capLength: 0.035,
    capDiameter: 0.018,
    mass: 0.018,
  },
  mascaraWand: {
    tubeLength: 0.0725,
    wallThickness: 0.0018,
    capLength: 0.035,
    capDiameter: 0.018,
    stemLength: 0.042,
    stemDiameter: 0.0025,
    brushLength: 0.025,
    brushDiameter: 0.009,
    mass: 0.007,
  },
};
