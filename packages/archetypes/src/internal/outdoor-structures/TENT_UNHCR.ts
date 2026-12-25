import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * What UNHCR's family tent weighs, read in its later specification.
 *
 * @reference [UNHCR Family Tent eco-design (SH-TE-10028)](https://www.unhcr.org/sites/default/files/2025-02/family-tent-eco-design.pdf):
 *   p. 6 dimensions and structure.
 */
export const TENT_UNHCR: IAutoMovieModelSource = {
  type: "web",
  title: "UNHCR, Family Tent, eco-design (SH-TE-10028)",
  address: "https://www.unhcr.org/sites/default/files/2025-02/family-tent-eco-design.pdf",
  reads: 'p. 6, "approximately 49-53 kg" packed',
};
