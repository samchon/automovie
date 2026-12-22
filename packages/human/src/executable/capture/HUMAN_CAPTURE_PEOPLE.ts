import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { F_AVERAGE_PARAMETERS } from "../F_AVERAGE_PARAMETERS";
import { M_AVERAGE_PARAMETERS } from "../M_AVERAGE_PARAMETERS";
import { F_FINISHED_PARAMETERS } from "./skin-appearance/F_FINISHED_PARAMETERS";

/** Every person the capture subjects offer, by the parameters that define it. */
export const HUMAN_CAPTURE_PEOPLE: Readonly<
  Record<string, IAutoMovieHumanParameters>
> = {
  "f-average": F_AVERAGE_PARAMETERS,
  "f-finished": F_FINISHED_PARAMETERS,
  "m-average": M_AVERAGE_PARAMETERS,
};
