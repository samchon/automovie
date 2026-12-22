/**
 * A washing machine's round openings, each a regular polygon with a flat below:
 * corner radii in metres, and the drum's volume in cubic metres.
 *
 * The drum's radius is an authored shape, from which its depth follows.
 *
 * @reference Bosch, WAN28255GB specification sheet,
 *   https://media3.bosch-home.com/Documents/specsheet/en-GB/WAN28255GB.pdf: the
 *   drum's 65 litres.
 * @reference Bosch, WAN282X0GB specification sheet,
 *   https://media3.bosch-home.com/Documents/specsheet/en-GB/WAN282X0GB.pdf: the
 *   30 cm porthole of a related machine, halved for the lip's radius.
 */
export const WASHER_OPENINGS = {
  drum: { sides: 8, radius: 0.22, volume: 0.065 },
  lip: { sides: 12, radius: 0.15 },
} as const;
