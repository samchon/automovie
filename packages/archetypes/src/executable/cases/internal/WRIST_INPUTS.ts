/** Synthetic closed hardware for the two measured cuff models. */
const hardware = { perimeter: 0.18, strand: 0.0035, boxHeight: 0.012, boxWidth: 0.028, boxLength: 0.0145, link: 0.003 } as const;

export const WRIST_INPUTS = {
  "700C": { ...hardware, model: "700C", chain: 0.048 },
  "700C-6X": { ...hardware, model: "700C-6X" },
} as const;
