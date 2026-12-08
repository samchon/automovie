import type { IHumanEyeConstructionParams } from "./eye-construction/IHumanEyeConstructionParams";

/**
 * Specimen parameter preset for F1's eye globe seating, orbital pocket gap,
 * and bilateral palpebral-fissure port outlines.
 *
 * Basis and provisional status: these values are single-specimen F1-calibrated
 * parameters (`Own` / `ESTIMATE` in `f1-rules.md`), isolated here as pure data
 * injected into the general eye-construction and eyelid-port builders. Both the
 * seating offsets (`apexRecessionMm`, `equatorRecessionMm`,
 * `posteriorRecessionMm`, `visibleCapAdvanceMm`, `capBlendMm`) and the frontal
 * arch tables (`hostArches`, `pocketArches`, `rimCentreMm`) are immature
 * starting points to be superseded by anatomy-driven orbital and eyelid laws.
 */
export const HUMAN_F1_EYE_PARAMS: IHumanEyeConstructionParams = {
  // Transverse bounding extent of F1's positive-side globe in the head frame, mm.
  globeDiameterMm: 29.955,
  // F1's corneal apex, equator, and posterior pole recessions behind the scaled biometric profile, mm.
  apexRecessionMm: 0.237,
  equatorRecessionMm: 1.2,
  posteriorRecessionMm: 1.41,
  // Limbal blend span in biometric units before scaling to `globeDiameterMm`, mm.
  limbalWidthMm: 3.75,
  // Visible anterior cap advance over the buried globe and its ease-in blend span, mm.
  visibleCapAdvanceMm: 0.76,
  capBlendMm: 5,
  // Tear-film and conjunctival-sac radial clearance between globe and pocket wall, mm.
  conjunctivalGapMm: 0.2,
  eyelidPort: {
    referenceCanthalSpanMm: 33.00157785415647,
    rimCentreMm: [-2.2, 1.5],
    columns: 160,
    rows: 20,
    railScanMm: 0.2,
    // F1 +Z palpebral-fissure host loop (`trunk`) in head frontal coordinates
    // relative to `eye.origin` ([dZ, dY] mm; dZ > 0 lateral, dY > 0 up).
    hostArches: {
      tipFilletMm: 0.7,
      upper: [
        [-10.95, -4.15],
        [-10.6, -3.05],
        [-10.13, -1.9],
        [-9.53, -1.05],
        [-8.53, -0.25],
        [-7.03, 0.8],
        [-5.03, 1.95],
        [-2.53, 2.8],
        [-0.03, 3.18],
        [2.97, 3.18],
        [5.97, 2.95],
        [8.97, 2.65],
        [11.47, 2.0],
        [12.97, 1.25],
        [13.97, 0.15],
        [14.27, -0.75],
      ],
      lower: [
        [-10.95, -4.15],
        [-10.55, -4.95],
        [-10.13, -5.5],
        [-9.53, -5.95],
        [-8.53, -6.28],
        [-7.03, -6.65],
        [-5.03, -7.05],
        [-2.53, -7.42],
        [-0.03, -7.6],
        [2.97, -7.42],
        [5.97, -6.88],
        [8.97, -5.85],
        [11.47, -4.35],
        [12.97, -3.0],
        [13.97, -1.65],
        [14.27, -0.75],
      ],
    },
    // F1 +Z conjunctival-fornix rail on `eye.pocket`, enclosing `hostArches`
    // in the frontal plane so the eyelid band rolls smoothly onto the globe.
    pocketArches: {
      tipFilletMm: 0.7,
      upper: [
        [-11.45, -4.15],
        [-11.05, -2.75],
        [-10.48, -1.5],
        [-9.75, -0.55],
        [-8.65, 0.25],
        [-7.03, 1.25],
        [-5.03, 2.38],
        [-2.53, 3.22],
        [-0.03, 3.58],
        [2.97, 3.58],
        [5.97, 3.35],
        [8.97, 3.05],
        [11.47, 2.4],
        [13.05, 1.62],
        [14.15, 0.5],
        [14.68, -0.75],
      ],
      lower: [
        [-11.45, -4.15],
        [-11.0, -5.25],
        [-10.48, -5.98],
        [-9.8, -6.48],
        [-8.65, -6.88],
        [-7.03, -7.25],
        [-5.03, -7.65],
        [-2.53, -8.02],
        [-0.03, -8.2],
        [2.97, -8.02],
        [5.97, -7.48],
        [8.97, -6.45],
        [11.47, -4.95],
        [13.1, -3.55],
        [14.18, -2.1],
        [14.68, -0.75],
      ],
    },
  },
};
