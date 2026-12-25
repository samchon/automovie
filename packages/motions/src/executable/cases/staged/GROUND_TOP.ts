import type { IAutoMovieFrameBody } from "@automovie/interface";

import { onPart } from "../../../internal/statement/onPart";

/** The level face of the body `GROUND`, with `+Y` up and its origin where the axes of the world meet. */
export const GROUND_TOP: IAutoMovieFrameBody = onPart("ground", "top");
