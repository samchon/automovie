import type { AutoMovieArchetypeJewelrySmall } from "../../../../templates/props/AutoMovieArchetypeJewelrySmall";

export const JEWELRY_SMALL_REFERENCE: {
  readonly earring: Omit<AutoMovieArchetypeJewelrySmall.IEarringParams, "kind" | "location" | "id" | "side">;
  readonly bracelet: Omit<AutoMovieArchetypeJewelrySmall.IBraceletParams, "kind" | "location" | "id">;
  readonly decorativeHairpin: Omit<
    AutoMovieArchetypeJewelrySmall.IHairpinParams,
    "kind" | "location" | "id"
  >;
} = {
  earring: {
    hoopDiameter: 0.015,
    dropLength: 0.02,
    stoneDiameter: 0.008,
    wire: 0.001,
    mass: 0.003,
  },
  bracelet: { diameter: 0.07, wire: 0.004, mass: 0.02 },
  decorativeHairpin: {
    length: 0.09,
    wire: 0.0015,
    ornamentDiameter: 0.018,
    mass: 0.008,
  },
};
