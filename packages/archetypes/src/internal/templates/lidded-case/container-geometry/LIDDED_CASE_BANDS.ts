import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeLiddedCase } from "../../../../templates/props/AutoMovieArchetypeLiddedCase";

/** Plywood accessory cases, by their inside size, board and weight. */
const SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Thomann, Thon accessory case 60 x 40 x 40",
      address: "https://www.thomann.ie/thon_zubehoercase_60x40x40.htm",
      reads: "60 x 40 x 40 cm inside, 7 mm board, 10.5 kg",
    },
    {
      type: "web",
      title: "Thomann, Thon accessory case 100 x 40 x 40",
      address: "https://www.thomann.co.uk/thon_zubehoercase_1004040.htm",
      reads: "100 x 40 x 40 cm inside, 14.4 kg",
    },
    {
      type: "web",
      title: "Thomann, Flyht Pro accessory case 120 x 40 x 40",
      address: "https://ae.thomann.de/flyht_pro_accessory_case_120x40x40_wheel.htm",
      reads: "120 x 40 x 40 cm inside, 10 mm board, 25.6 kg",
    },
  ],
};

/**
 * The band of each lidded case dimension. An outside size is the inside size
 * and a board at either end, without the corner irons.
 */
export const LIDDED_CASE_BANDS: Readonly<
  Record<AutoMovieArchetypeLiddedCase.Dimension, IAutoMovieModelBand>
> = {
  width: AutoMovieArchetypeDraw.band("m", 0.614, 1.22, SOURCE),
  height: AutoMovieArchetypeDraw.band("m", 0.414, 0.42, SOURCE),
  depth: AutoMovieArchetypeDraw.band("m", 0.414, 0.42, SOURCE),
  wall: AutoMovieArchetypeDraw.band("m", 0.007, 0.01, SOURCE),
  mass: AutoMovieArchetypeDraw.band("kg", 10.5, 25.6, SOURCE),
};
