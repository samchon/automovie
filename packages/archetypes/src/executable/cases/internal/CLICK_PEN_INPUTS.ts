/**
 * An authored retractable pen. The barrel and its button make up the 143 mm
 * length and the 11 mm body of a common gel pen; the button's own size and
 * travel are authored, not measured.
 */
export const CLICK_PEN_INPUTS = {
  length: 0.135,
  thickness: 0.011,
  mass: 0.0105,
  clickButton: { length: 0.008, diameter: 0.006, travel: 0.005 },
} as const;
