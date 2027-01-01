import type { AutoMovieArchetypeToilet } from "../../../templates/architecture/AutoMovieArchetypeToilet";
import type { IAutoMovieModelBand } from "@automovie/interface";
import type { IAutoMovieModelValue } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { TOILET_HIGHLINE_SOURCE } from "./TOILET_HIGHLINE_SOURCE";

export const TOILET_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeToilet.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
> = {
  seat: AutoMovieArchetypeDraw.band("m", 0.43, 0.485, {
    type: "web" as const,
    title: "2010 ADA Standards",
    address: "https://www.access-board.gov/ada/" as const,
    reads: "604.4, the seat 17 to 19 in (430 to 485 mm) above the floor",
  }),
  length: AutoMovieArchetypeDraw.value("m", 0.756, TOILET_HIGHLINE_SOURCE),
  seatDepth: AutoMovieArchetypeDraw.value("m", 0.422, TOILET_HIGHLINE_SOURCE),
  wallGap: AutoMovieArchetypeDraw.value("m", 0.019, TOILET_HIGHLINE_SOURCE),
  tankWidth: AutoMovieArchetypeDraw.value("m", 0.46, TOILET_HIGHLINE_SOURCE),
  tankDepth: AutoMovieArchetypeDraw.value("m", 0.219, TOILET_HIGHLINE_SOURCE),
  tankTop: AutoMovieArchetypeDraw.value("m", 0.794, TOILET_HIGHLINE_SOURCE),
};
