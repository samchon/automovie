import type { IAutoMovieDrivenCurve } from "@automovie/interface";

import type { IHumanMuscleBelly } from "./IHumanMuscleBelly";

/**
 * Effort of the calf over the ankle's flexion in degrees, whole from 0.52
 * radians of plantar flexion.
 *
 * @reference Humanoit ab8ca9cfab (MIT), `src/extremities/lower-leg.js`,
 *   `lowerLegDrive`: `lift`, on a leg that carries the body's weight.
 * @todo A pose declares no effort, so a hanging foot that points down shows the
 *   calf of a raised heel. Waits for a declared load or effort.
 */
const RAISE: IAutoMovieDrivenCurve = {
  points: [
    { source: (-0.52 * 180) / Math.PI, output: 1 },
    { source: 0, output: 0 },
  ],
};

/** Flexion of the knee in degrees at which the source's `flex` is whole. */
const BENT: number = (1.45 * 180) / Math.PI;

/**
 * The bellies of the calf: the two heads of the gastrocnemius and the soleus.
 *
 * Their effort at a full raise of the heel leaves the gastrocnemius, which also
 * crosses the knee, as the knee bends, and the soleus takes it over.
 *
 * Ultrasound shows the need. From rest to the strongest contraction the lateral
 * head thickens by 5 to 7 mm and the soleus by 6 to 7 mm (Maganaris,
 * Baltzopoulos and Sargeant 1998, "In vivo measurements of the triceps surae
 * complex architecture in man", J Physiol 512).
 *
 * @reference Humanoit ab8ca9cfab (MIT), `src/extremities/lower-leg-contours.js`,
 *   `paths`, `calf-fibres.js`, `calfFibres`, and
 *   `lower-leg.js`, `lowerLegDrive`.
 */
export const HUMAN_CALF_BELLIES: readonly IHumanMuscleBelly[] = [
  {
    name: "gastrocnemius_medial",
    sections: sectionsOf([
      [41, -0.31, -0.68, 0.023, 0.016],
      [44, -0.321, -0.68, 0.158, 0.062],
      [50, -0.316, -0.646, 0.312, 0.142],
      [58, -0.304, -0.607, 0.389, 0.225],
      [66, -0.318, -0.585, 0.41, 0.268],
      [76, -0.327, -0.543, 0.389, 0.275],
      [84, -0.346, -0.508, 0.347, 0.238],
      [91, -0.388, -0.445, 0.246, 0.173],
      [96, -0.37, -0.399, 0.146, 0.082],
      [98, -0.355, -0.368, 0.079, 0.042],
    ]),
    contraction: 0.36,
    gain: 1.55,
    flank: 0,
    effort: [
      RAISE,
      {
        points: [
          { source: 0, output: 1 },
          { source: BENT, output: 0.28 },
        ],
      },
    ],
  },
  {
    name: "gastrocnemius_lateral",
    sections: sectionsOf([
      [48, 0.366, -0.664, 0.027, 0.015],
      [50, 0.356, -0.654, 0.128, 0.047],
      [56, 0.357, -0.61, 0.253, 0.133],
      [66, 0.389, -0.57, 0.286, 0.218],
      [74, 0.374, -0.562, 0.318, 0.266],
      [82, 0.36, -0.529, 0.332, 0.259],
      [90, 0.374, -0.46, 0.263, 0.196],
      [96, 0.395, -0.404, 0.128, 0.087],
      [98, 0.392, -0.379, 0.071, 0.044],
    ]),
    contraction: 0.36,
    gain: 1.55,
    flank: 0,
    effort: [
      RAISE,
      {
        points: [
          { source: 0, output: 1 },
          { source: BENT, output: 0.28 },
        ],
      },
    ],
  },
  {
    name: "soleus",
    sections: sectionsOf([
      [17, -0.02, -0.61, 0.035, 0.014],
      [23, -0.035, -0.54, 0.28, 0.091],
      [32, -0.043, -0.483, 0.51, 0.192],
      [44, -0.035, -0.423, 0.63, 0.2],
      [56, -0.025, -0.38, 0.678, 0.17],
      [70, -0.039, -0.281, 0.694, 0.124],
      [79, -0.017, -0.224, 0.614, 0.103],
      [84, 0.072, -0.194, 0.472, 0.079],
      [88, 0.293, -0.181, 0.173, 0.043],
      [89, 0.356, -0.18, 0.063, 0.017],
    ]),
    contraction: 0.32,
    gain: 0.46,
    flank: 0.87,
    effort: [
      RAISE,
      {
        points: [
          { source: 0, output: 0.72 },
          { source: 0.56 * BENT, output: 1 },
        ],
      },
    ],
  },
];

/** Rows of percent along the shin, then middle and half extents. */
function sectionsOf(
  rows: readonly (readonly [number, number, number, number, number])[],
): IHumanMuscleBelly.ISection[] {
  return rows.map(
    ([at, out, front, width, depth]): IHumanMuscleBelly.ISection => ({
      at: at / 100,
      out,
      front,
      width,
      depth,
    }),
  );
}
