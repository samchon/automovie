import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * UNHCR's family tent, read on the drawings of its specification.
 *
 * @reference [UNHCR Family Tent item 05353](https://cms.emergency.unhcr.org/sites/default/files/Family%20Tent.pdf):
 *   June 2014 specification drawing dimensions.
 */
export const TENT_DRAWING: IAutoMovieModelSource.IWeb = {
  type: "web",
  title: "UNHCR, Family Tent, item 05353, June 2014",
  address: "https://cms.emergency.unhcr.org/sites/default/files/Family%20Tent.pdf",
  reads: "outer frame 4.00 by 4.00 m with a 4 m ridge at 2.2 m, side walls 1.25 m high at the frame, vestibules 1.30 m deep that end 1.40 m wide and high, 6.60 m over all; outer doors 1.3 by 1.4 m; inner tent 3.8 by 3.95 m, 2.1 m high at the centre and 1.15 m at the wall, its doors 1.0 by 1.75 m; a tolerance of 3 % either way on every size",
};
