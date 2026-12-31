import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

export const CAR_BANDS_SHARED: Readonly<Record<"doorSwing", IAutoMovieModelBand>> = {
  doorSwing: AutoMovieArchetypeDraw.band("degrees", 60, 70, {
    type: "web",
    title: "US patent 6817062 B2",
    address: "https://patents.google.com/patent/US6817062B2/en",
    reads: "a door hinge whose full opening is set at about 60 to 70 degrees",
  }),
};
