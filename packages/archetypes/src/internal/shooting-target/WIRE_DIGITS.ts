/**
 * Each digit as one bent wire about its own middle, in shares of its height. A
 * bend runs from one angle to another round its center, in degrees from `+X`
 * toward `+Y`. A loop stops a degree short of a turn, since a full one leaves out the
 * corner that closes it. Authored.
 */
export const WIRE_DIGITS: Readonly<Record<string, readonly WireStation[]>> = {
  "0": [{ center: [0, 0], radii: [0.28, 0.5], from: 90, to: 449 }],
  "1": [{ at: [-0.18, 0.3] }, { at: [0, 0.5] }, { at: [0, -0.5] }],
  "2": [
    { center: [0, 0.22], radii: [0.28, 0.28], from: 170, to: -30 },
    { at: [-0.28, -0.5] },
    { at: [0.28, -0.5] },
  ],
  "3": [
    { center: [0, 0.25], radii: [0.25, 0.25], from: 150, to: -75 },
    { center: [0, -0.25], radii: [0.28, 0.25], from: 75, to: -150 },
  ],
  "4": [
    { at: [0.12, -0.5] },
    { at: [0.12, 0.5] },
    { at: [-0.28, -0.17] },
    { at: [0.28, -0.17] },
  ],
  "5": [
    { at: [0.25, 0.5] },
    { at: [-0.22, 0.5] },
    { at: [-0.25, 0] },
    { center: [0, -0.2], radii: [0.28, 0.3], from: 120, to: -140 },
  ],
  "6": [
    { at: [0.15, 0.5] },
    { center: [0, -0.2], radii: [0.28, 0.3], from: 160, to: 519 },
  ],
  "7": [{ at: [-0.28, 0.5] }, { at: [0.28, 0.5] }, { at: [-0.1, -0.5] }],
  "8": [
    { center: [0, 0.25], radii: [0.24, 0.25], from: -70, to: 250 },
    { center: [0, -0.25], radii: [0.28, 0.25], from: 110, to: 430 },
  ],
  "9": [
    { at: [-0.15, -0.5] },
    { center: [0, 0.2], radii: [0.28, 0.3], from: -20, to: 339 },
  ],
};

type Pair = readonly [number, number];

/** A corner of the wire, or a bend. */
type WireStation =
  | { readonly at: Pair }
  | {
      readonly center: Pair;
      readonly radii: Pair;
      readonly from: number;
      readonly to: number;
    };
