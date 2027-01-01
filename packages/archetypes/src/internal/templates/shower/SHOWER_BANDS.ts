import type { AutoMovieArchetypeShower } from "../../../templates/architecture/AutoMovieArchetypeShower";
import type { IAutoMovieModelBand } from "@automovie/interface";
import type { IAutoMovieModelValue } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

export const SHOWER_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeShower.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
> = {
  interior: AutoMovieArchetypeDraw.value("m", 0.915, {
    type: "web" as const,
    title: "2010 ADA Standards",
    address: "https://www.access-board.gov/ada/" as const,
    reads: "608.2.1, a transfer shower 36 x 36 in (915 x 915 mm) inside",
  }),
  seat: AutoMovieArchetypeDraw.band("m", 0.43, 0.485, {
    type: "web" as const,
    title: "2010 ADA Standards",
    address: "https://www.access-board.gov/ada/" as const,
    reads: "610.3, a shower seat's top 17 to 19 in (430 to 485 mm) above the floor",
  }),
  seatDepth: AutoMovieArchetypeDraw.band("m", 0.38, 0.405, {
    type: "web" as const,
    title: "2010 ADA Standards",
    address: "https://www.access-board.gov/ada/" as const,
    reads: "610.3.1, the seat's front edge 15 to 16 in (380 to 405 mm) from the seat wall",
  }),
  control: AutoMovieArchetypeDraw.band("m", 0.965, 1.22, {
    type: "web" as const,
    title: "2010 ADA Standards",
    address: "https://www.access-board.gov/ada/" as const,
    reads: "608.5.1, a transfer shower's controls 38 to 48 in (965 to 1220 mm) above the shower floor",
  }),
};
