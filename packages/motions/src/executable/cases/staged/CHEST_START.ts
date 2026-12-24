import type { IAutoMovieFrameReference } from "@automovie/interface";

import { held } from "../../../internal/statement/held";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";

/** Where the chest of the person `a` is at the begin. Work in free air before a body lies so many arms from there. */
export const CHEST_START: IAutoMovieFrameReference = held(onPart("a", "chest"), STAGE_START);
