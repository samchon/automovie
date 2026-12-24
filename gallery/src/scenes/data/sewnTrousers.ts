import { AutoMovieArchetypeTrousers } from "@automovie/archetypes";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentFabric,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/scenes/data/sewnTrousers.ts",
  line: 1,
  column: 1,
};

/**
 * Indigo trousers of cotton twill, cut to a wearer's tape measures and hung at the
 * wearer's waist.
 *
 * @todo Waits for `AutoMovieArchetypeTrousers` to take every length from the wearer that
 *   a dressing names, as it takes the arcs of the waist and the seat. Then one
 *   declaration fits each take's body and no tape is read here.
 * @param subject The trousers' subject id.
 * @param wearer The wearing performer's subject id.
 * @param tape The wearer's measures, metres.
 */
export function sewnTrousers(
  subject: string,
  wearer: string,
  tape: IAutoMovieModelProducts.ITailorMeasurements,
): IPlaygroundComposition.IGarment {
  const quarters = (value: number): AutoMovieArchetypeTrousers.IQuarters =>
    ({ frontLeft: value, frontRight: value, backLeft: value, backRight: value });
  // FreeSewing's titan puts the fork `crotchDrop` of 2 % deeper than the
  // upper leg, measured down from the waist: `points.fork.y =
  // points.upperLegY.y * (1 + options.crotchDrop)` (`back.mjs` and
  // `front.mjs`, `designs/titan`, `8a8de5a271`). Its `waistToUpperLeg` runs to
  // where the upper leg's girth is taken, which is the gluteal furrow here.
  const fork: number = tape.waistHeight - (tape.waistHeight - tape.glutealFurrow) * 1.02;
  const leg: AutoMovieArchetypeTrousers.ILeg = {
    thigh: tape.thigh, ease: 0.04, knee: fork - tape.kneeHeight, kneeGirth: tape.knee,
    hem: 0.4, passage: tape.heel, inseam: tape.inseam,
  };
  return {
    subject,
    wearer,
    layer: {
      garment: AutoMovieArchetypeTrousers.draft(LOCATION, {
        density: TWILL.density,
        waist: quarters(tape.waist / 4),
        // A quarter circle wider by the clearance.
        waistEase: quarters(Math.PI / 2 * CLEARANCE),
        seat: quarters(tape.hip / 4), seatEase: quarters(0.01),
        crotch: { front: tape.crotchFront, back: tape.crotchBack },
        crotchEase: { front: 0, back: 0.01 }, centre: { front: 0.01, back: 0.03 },
        rise: tape.waistHeight - fork, depth: tape.waistToSeat, band: BAND,
        left: leg, right: leg, levels: [], darts: [], pockets: { front: true, back: true },
        allowance: { seam: 0.01, waist: 0.01, hem: 0.03 },
        segments: 8, spacing: 0.03,
      }),
      at: { x: 0, y: tape.waistHeight, z: 0 },
      fabric: TWILL,
      clearance: CLEARANCE,
      stretch: STRETCH,
    },
    // The waistband stays up by its fit and slides over the hips as they bend.
    band: { joint: "hips" },
    material: {
      id: "indigo",
      name: null,
      baseColor: { r: 0.05, g: 0.1, b: 0.24, a: 1, hex: null },
      roughness: 0.8,
      metallic: 0,
      emissive: null,
      opacity: 1,
      baseColorTexture: null,
      doubleSided: true,
    },
  };
}

/**
 * The cotton trouser twill of Mahnić Naglić, Petrak and Tomljenović, "Analysis
 * of Woven Fabric Mechanical Properties in the Context of Sustainable Clothing
 * Development Process", Polymers 17(15) 2013, 2025, doi 10.3390/polym17152013:
 * density and thickness of table 1, and of table 4 the stiffnesses whose
 * simulated trousers came closest to the sewn ones. Bending is the mean of
 * warp and weft as table 2 measured it, 0.356 and 0.093 cN cm. The conversions
 * beneath it and in table 4 are ten times smaller than that measurement, and a
 * cloth of this weight would hang over a finger's width like a veil with them.
 * The study gives no damping. The indexed XPBD edge and
 * dihedral compliances invert the mean warp/weft extensional stiffness and
 * Grinspun equilateral-mesh hinge stiffness (`2 sqrt(3) * bending`).
 *
 * @todo Waits for the engine to derive both compliances from the stiffnesses of any
 *   fabric. Then `indexed` goes.
 */
const TWILL: IAutoMovieGarmentFabric = {
  id: "cotton-elastane-twill",
  density: 0.22658,
  thickness: 0.00052,
  warp: 691.472,
  weft: 425.985,
  shear: 89.21,
  bending: 2.245e-5,
  damping: 0,
  indexed: {
    stretchCompliance: 2 / (691.472 + 425.985),
    dihedralCompliance: 1 / (2 * Math.sqrt(3) * 2.245e-5),
  },
};

/**
 * The largest strain the same study measured on the worn trousers in a squat,
 * across the back of the hips.
 */
const STRETCH: number = 0.126;

/** From the skin to the middle of the cloth, metres. */
const CLEARANCE: number = 0.001;

/** Depth of the waistband, metres. */
const BAND: number = 0.035;
