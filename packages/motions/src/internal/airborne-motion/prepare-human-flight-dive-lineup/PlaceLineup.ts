import type { IAutoMovieVector3, IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

import type { IShapeKey as IPrepareHumanFlightDiveLineupShapeKey } from "./IShapeKey";

export type PlaceLineup = (end: number, keys?: readonly IPrepareHumanFlightDiveLineupShapeKey[], placedHips?: IAutoMovieVector3) => IAutoMovieMotionHumanPreparedPart;
