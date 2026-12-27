/** Measurements in millimetres for the upright leg sections, without the hip. */
export const HUMAN_TEST_LEGS = {
  woman: {
    stature: 1629, thighCircumference: 580, lowerThighCircumference: 377, kneeCircumference: 365, calfCircumference: 352, ankleCircumference: 205,
    kneeBreadth: 92.5, bimalleolarBreadth: 64.4, sex: "female" as const, bodyFatPercentage: 28,
  },
  man: {
    stature: 1756, thighCircumference: 597, lowerThighCircumference: 392, kneeCircumference: 384, calfCircumference: 377, ankleCircumference: 221.7,
    kneeBreadth: 100, bimalleolarBreadth: 72, sex: "male" as const, bodyFatPercentage: 20,
  },
};
