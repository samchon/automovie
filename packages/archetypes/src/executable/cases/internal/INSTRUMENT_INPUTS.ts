// Synthetic construction inputs in metres, kilograms and degrees.
export const INSTRUMENT_INPUTS = {
  uprightPiano: {
    kind: "uprightPiano",
    width: 1.53, height: 1.21, depth: 0.61, mass: 228,
    keyHeight: 28 * 0.0254, octave: 0.165, keyLength: 0.15,
    blackLength: 0.095, dip: 0.01, blackRise: 0.5 * 0.0254,
    white: 0.02, blackWidth: 0.0137, gap: 0.001, cheek: 0.06,
    fallboard: 0.015, bedThickness: 0.04,
    pedal: {
      right: 0.09, restHeight: 0.067, projection: 0.095,
      width: 0.047, depth: 0.115, thickness: 0.012, travel: 7.256747307537,
    },
  },
  guitar: {
    kind: "guitar",
    bodyLength: 20 * 0.0254, bodyWidth: 15.625 * 0.0254,
    bodyDepth: 4.875 * 0.0254, mass: 4.25 * 0.45359237,
    neckThickness: 0.022, head: 0.19, headWidthRatio: 1.6,
  },
  violin: { kind: "violin", scroll: 0.09, mass: 0.45 },
  sideDrum: { kind: "sideDrum" },
  bugle: {
    kind: "bugle", length: 15 * 0.0254, bell: 0.126,
    mass: 0.68, tube: 0.013, flare: 0.06,
  },
} as const;
