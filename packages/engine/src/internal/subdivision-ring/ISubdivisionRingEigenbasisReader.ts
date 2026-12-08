import type { IAutoMovieSubdivisionRingEigenbasis } from "@automovie/interface";

import type { SubdivisionRingPoints } from "./SubdivisionRingPoints";

export type ISubdivisionRingEigenbasisReader = (
  ring: SubdivisionRingPoints,
) => IAutoMovieSubdivisionRingEigenbasis.IResult;
