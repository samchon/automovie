import type { AutoMovieArchetypeStandingLamp } from "../../models/props/household/AutoMovieArchetypeStandingLamp";

/**
 * One lamp of each kind, metres and kilograms. The plate, the post and the shade's wall are
 * estimates, and so is the whole mass of the table lamp.
 *
 * @reference [IKEA, RINGSTA / SKAFTET table lamp](https://www.ikea.com/sa/en/p/ringsta-skaftet-table-lamp-white-nickel-plated-s79386565):
 *   the sizes of base, stem and shade.
 * @reference [IKEA, RINGSTA / SKAFTET floor lamp](https://www.ikea.com/gb/en/p/ringsta-skaftet-floor-lamp-white-nickel-plated-s99387446):
 *   the sizes of base, stem and shade, and the net weights of both packages.
 */
export const STANDING_LAMP_SIZES: Readonly<
  Record<
    AutoMovieArchetypeStandingLamp.Kind,
    Readonly<Record<AutoMovieArchetypeStandingLamp.PartDimension | "mass", number>>
  >
> = {
  tableLamp: {
    overall: 0.41,
    stem: 0.3,
    base: 0.15,
    height: 0.15,
    shade: 0.19,
    shadeMass: 0.19,
    plate: 0.015,
    post: 0.012,
    wall: 0.001,
    mass: 0.81,
  },
  floorLamp: {
    overall: 1.53,
    stem: 1.3,
    base: 0.29,
    height: 0.31,
    shade: 0.42,
    shadeMass: 0.49,
    plate: 0.029,
    post: 0.0232,
    wall: 0.001,
    mass: 3.06 + 0.49,
  },
};
