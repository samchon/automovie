import type { AutoMovieHumanSex } from "@automovie/interface";

import type { IHumanSurveyModel } from "./IHumanSurveyModel";
import type { IHumanSurveySupport } from "./IHumanSurveySupport";

/**
 * Empirical support by survey and sex from the four working files used by
 * HUMAN_SURVEY_MODELS. Age in completed years gates transfer only. ANSUR
 * II supplies ages per row. For 1988 use the nonempty age cells of Table 1,
 * p. 4 of NATICK/TR-89/044. The CSV files omit individual ages.
 *
 * Centre stature in mm and mass in kg. Regress mass on stature. Divide
 * centred stature and the mass residual by their population RMS values.
 * In this standardized plane, radius is the minimum perpendicular distance
 * from the origin to a convex hull edge. The entire closed disk therefore
 * stays in the observed bivariate hull. It says nothing about age-specific
 * density or the support of any additional observation.
 */
export const HUMAN_SURVEY_SUPPORT: Readonly<
  Record<IHumanSurveyModel["survey"], Record<AutoMovieHumanSex, IHumanSurveySupport>>
> = {
  "ANSUR II": {
    female: {
      age: [17, 58],
      excluded: [57],
      stature: 1628.4733131923465,
      mass: 67.75820745216518,
      slope: 0.09127815231795759,
      statureRms: 64.18334719535896,
      residualRms: 9.288661240382947,
      radius: 2.4101490576874314,
      samples: 1986,
      validation: 1878,
    },
    male: {
      age: [17, 58],
      stature: 1756.2146006859382,
      mass: 85.5239588437043,
      slope: 0.09727338032142288,
      statureRms: 68.5423904388004,
      residualRms: 12.558868927389321,
      radius: 2.6404215450451662,
      samples: 4082,
      validation: 3938,
    },
  },
  "ANSUR 1988": {
    female: {
      age: [18, 50],
      stature: 1629.3722826086957,
      mass: 62.01490036231892,
      slope: 0.0694164409096487,
      statureRms: 63.58951803725196,
      residualRms: 7.086993124280031,
      radius: 2.420595841043588,
      samples: 2208,
      validation: 2081,
    },
    male: {
      age: [17, 51],
      excluded: [49, 50],
      stature: 1755.8077790304396,
      mass: 78.48680947012403,
      slope: 0.0907706061836744,
      statureRms: 66.78840307293977,
      residualRms: 9.302148470406618,
      radius: 2.448415445498797,
      samples: 1774,
      validation: 1689,
    },
  },
};

// Keep the population used for interval certification fixed for every replay.
for (const survey of Object.values(HUMAN_SURVEY_SUPPORT)) {
  for (const group of Object.values(survey)) {
    Object.freeze(group.age);
    if (group.excluded !== undefined) Object.freeze(group.excluded);
    Object.freeze(group);
  }
  Object.freeze(survey);
}
Object.freeze(HUMAN_SURVEY_SUPPORT);
