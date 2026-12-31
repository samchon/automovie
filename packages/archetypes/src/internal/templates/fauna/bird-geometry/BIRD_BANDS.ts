import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeBird } from "../../../../templates/animals/AutoMovieArchetypeBird";
import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";

/**
 * The rock pigeon's (Columba livia) length, wingspan and mass for both sexes,
 * as the Cornell Lab of Ornithology lists them.
 */
export const BIRD_BANDS: Readonly<
  Record<AutoMovieArchetypeBird.Dimension, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeDraw.band("m", 0.3, 0.36, {
    type: "web",
    title: "Cornell Lab of Ornithology, All About Birds, Rock Pigeon",
    address: "https://www.allaboutbirds.org/guide/Rock_Pigeon/id",
    reads: "length 11.8 to 14.2 in (30 to 36 cm), both sexes",
  }),
  span: AutoMovieArchetypeDraw.band("m", 0.5, 0.67, {
    type: "web",
    title: "Cornell Lab of Ornithology, All About Birds, Rock Pigeon",
    address: "https://www.allaboutbirds.org/guide/Rock_Pigeon/id",
    reads: "wingspan 19.7 to 26.4 in (50 to 67 cm), both sexes",
  }),
  mass: AutoMovieArchetypeDraw.band("kg", 0.265, 0.38, {
    type: "web",
    title: "Cornell Lab of Ornithology, All About Birds, Rock Pigeon",
    address: "https://www.allaboutbirds.org/guide/Rock_Pigeon/id",
    reads: "weight 9.3 to 13.4 oz (265 to 380 g), both sexes",
  }),
};
