/**
 * A washing machine's round openings, each a regular polygon with a flat below:
 * corner radii in metres, and the drum's volume in cubic metres.
 *
 * The WAN28255GB holds 65 litres, and the related WAN282X0GB opens 300 mm wide.
 * The drum's radius is an authored shape, from which its depth follows.
 *
 * @reference https://media3.bosch-home.com/Documents/specsheet/en-GB/WAN28255GB.pdf
 * @reference https://media3.bosch-home.com/Documents/specsheet/en-GB/WAN282X0GB.pdf
 */
export const WASHER_OPENINGS = {
  drum: { sides: 8, radius: 0.22, volume: 0.065 },
  lip: { sides: 12, radius: 0.15 },
} as const;
