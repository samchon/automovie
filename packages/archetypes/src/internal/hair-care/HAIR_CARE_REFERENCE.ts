import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";

/**
 * One layout of each brush head and of a dryer for display and for callers
 * without a measured specimen. Makers' figures give the paddle brush's length,
 * head and width and the round brush's barrel. Handles, thicknesses, bristles
 * and masses are estimates, and so is every figure of the dryer, since no
 * maker's page that divides one into housing, nozzle and handle was found. An
 * author can state all of them.
 *
 * @reference Mason Pearson, Popular Bristle & Nylon Hairbrush BN1,
 *   https://masonpearson.com/product/popular-bristle-nylon-hairbrush-bn1/:
 *   length 22.86 cm, width 7.62 cm and head 13 cm; `handleLength` is what the
 *   head leaves of the length.
 * @reference Lange, VolumePro Extra-Long Round Brush,
 *   https://langehair.com/products/volumepro-extra-long-round-brush: the 43 mm
 *   barrel, one of its four sizes.
 */
export const HAIR_CARE_REFERENCE: AutoMovieArchetypeHairCare.IReference = {
  hairbrush: {
    head: "paddle",
    handleLength: 0.0986,
    handleWidth: 0.032,
    handleThickness: 0.018,
    headLength: 0.13,
    headWidth: 0.0762,
    headThickness: 0.018,
    bristleLength: 0.014,
    mass: 0.12,
  },
  round: {
    head: "round",
    handleLength: 0.12,
    handleWidth: 0.028,
    handleThickness: 0.022,
    headLength: 0.12,
    headWidth: 0.043,
    bristleLength: 0.012,
    mass: 0.09,
  },
  hairdryer: {
    bodyDiameter: 0.09,
    bodyLength: 0.19,
    nozzleDiameter: 0.055,
    nozzleLength: 0.05,
    handleLength: 0.13,
    handleWidth: 0.032,
    handleDepth: 0.038,
    switchTravel: 0.008,
    mass: 0.55,
  },
};
