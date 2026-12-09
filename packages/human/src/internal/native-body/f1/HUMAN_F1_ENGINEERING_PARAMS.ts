import type { IHumanEngineeringParams } from "../engineering-cases/IHumanEngineeringParams";

/**
 * Pure F1 / ANSUR female engineering-case parameter preset.
 *
 * Provenance and maturity:
 * - `Source` (mixed-protocol provisional `P`): `siteCv` uses ANSUR II female
 *   (`n = 1986`) SD/mean ratios for hip (75.9/1021.2), omphalion (99.9/860.9),
 *   bust (82.7/946.9), neck (19.2/329.8) and ANSUR 1988 (`n = 2208`) for
 *   underbust (51/769.7); `predictorCvs` and `limbResponses` use ANSUR 1988
 *   female standardized regression coefficients (see
 *   `packages/human/docs/work/provisional-statistical-response-priors.md`).
 * - `ESTIMATE`: `bustConditionalRho = 0.8483` is a delta-method ratio
 *   approximation, not an observed multivariate correlation; sweep ranges
 *   (`supportBreadthDeltasMm`, `tissueScaleRatios`, `taggedPerturbation`,
 *   `lengthScaleRatios`) are engineering falsifier bounds, not joint population
 *   percentiles.
 */
export const HUMAN_F1_ENGINEERING_PARAMS: IHumanEngineeringParams = {
  baselineCaseId: "f1",
  baselineMode: "f1",
  quantileZ: 1.645,
  siteCv: {
    hip: 75.9 / 1021.2,
    omphalion: 99.9 / 860.9,
    underbust: 51 / 769.7,
    bust: 82.7 / 946.9,
    neck: 19.2 / 329.8,
  },
  bustConditionalRho: 0.8483,
  predictorCvs: [0.0622, 0.1045, 0.0662, 0.07, 0.0484],
  limbResponses: [
    {
      name: "upperArm",
      cv: 0.0807,
      beta: [0.361, 0.0439, 0.133, 0.1551, 0.2062],
    },
    {
      name: "elbow",
      cv: 0.0562,
      beta: [0.398, -0.0476, 0.1685, 0.0874, 0.3217],
    },
    {
      name: "forearm",
      cv: 0.0594,
      beta: [0.3054, -0.1302, 0.1306, 0.1383, 0.4021],
    },
    {
      name: "wrist",
      cv: 0.0455,
      beta: [0.315, -0.2287, 0.2412, -0.0013, 0.388],
    },
    {
      name: "rootLeg",
      cv: 0.0776,
      beta: [0.8463, -0.0043, -0.0401, 0.08, 0.066],
    },
    {
      name: "knee",
      cv: 0.0638,
      beta: [0.7491, -0.0481, 0.0622, -0.0935, 0.1568],
    },
    {
      name: "calf",
      cv: 0.0657,
      beta: [0.6549, -0.2382, 0.1821, 0.0033, 0.1226],
    },
  ],
  // Sweeps 0, -10, +10, -20, +20 mm around F1's 193.28 mm hip-joint-centre breadth.
  supportBreadthDeltasMm: [0, -10, 10, -20, 20],
  tissueScaleRatios: [0.8, 1.2],
  taggedPerturbation: {
    baseDelta: 0.02,
    spreadDelta: 0.02,
    siteDivisor: 20,
    hipBreadthShiftMm: 7,
  },
  lengthScaleRatios: [0.9, 1.1],
  qualifications: [
    "F1 provisional bare native-source proxies; no clinical/posture equivalence is inferred.",
    "Original per-site survey ends are engineering falsifiers, not a joint whole-person percentile.",
    "Wall calipers are primary; girths are derived checks. The converter explicitly selects isotropic wall tissue for all-site and recorded conditional limb response; a bust tape target is not converted, because the breast mound has no single representation yet, and stays an unmet named check.",
    "Digit depth follows wrist as a qualified unsupported prior; foot/toe and ankle remain held without a survey relation.",
    "Mixed protocol response P: ANSURII n1986 endpoints except underbust1988, ANSUR1988 n2208 conditional CV/beta; .8483 is a delta-method ratio approximation, not observed correlation or a multivariate held-all inverse. See packages/human/docs/work/provisional-statistical-response-priors.md.",
    "Resolved fields are not operator, anatomical, crack or visual acceptance.",
  ],
};
