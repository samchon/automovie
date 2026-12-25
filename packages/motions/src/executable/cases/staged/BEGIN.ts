import type { IAutoMovieInstantReference } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";

/** The moment at which the acts of a case set out, after a short stand. */
export const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
