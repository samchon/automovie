import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

/** Peerless lists the same metric adjustment envelope for both models. */
export const HANDCUFFS_BANDS: Readonly<
  Record<"perimeter", IAutoMovieModelBand>
> = {
  perimeter: AutoMovieArchetypeBand.metres(
    0.15,
    0.211,
    {
      type: "web",
      title: "Peerless 700C and 700C-6X",
      address: "https://www.peerless.net/product-reader/m700c",
      reads: "150 to 211 mm inside perimeter",
    },
  ),
};
