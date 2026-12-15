import type { AutoMovieArchetypeWall } from "../../architecture/building/AutoMovieArchetypeWall";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { WALL_PICTURE } from "../building-openings/WALL_PICTURE";

/** The band of each free dimension, by kind. */
export const WALL_BANDS: Readonly<
  Record<AutoMovieArchetypeWall.Kind, Readonly<Record<AutoMovieArchetypeWall.Dimension, IAutoMovieArchetypeBand>>>
> = {
  full: {
    height: AutoMovieArchetypeBand.metres(
      2.286,
      2.7,
      "IBC 2021 1208.2, ceilings at least 7 ft 6 in (2286 mm) (https://up.codes/viewer/illinois/ibc-2021/chapter/12/interior-environment); the upper end is an estimate",
      true,
    ),
    length: AutoMovieArchetypeBand.metres(2, 4, WALL_PICTURE, true),
    thickness: AutoMovieArchetypeBand.metres(0.1, 0.2, WALL_PICTURE, true),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      500,
      2000,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  low: {
    height: AutoMovieArchetypeBand.metres(
      0.43,
      1.067,
      "from the 17 in (430 mm) bench seat of 2010 ADA Standards 903.5 (https://www.access-board.gov/ada/) to the 42 in (1067 mm) guard of IBC 2021 1015.3, the latter seen only in search results",
      true,
    ),
    length: AutoMovieArchetypeBand.metres(1.5, 3, WALL_PICTURE, true),
    thickness: AutoMovieArchetypeBand.metres(0.2, 0.4, WALL_PICTURE, true),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      200,
      1000,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
};
