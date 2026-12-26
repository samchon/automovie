import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { tellMeasured } from "../statement-measuring/tellMeasured";
import { followTie } from "./followTie";

/** Answer what a stated tie remembers at one second, or tell what of the movement is missing. */
export function answerTie(
  { statement, second, side, ...movement }: AutoMovieKinematicsStatementMeasuring.ITieProps,
): IAutoMovieStagingResult<AutoMovieKinematicsStatementMeasuring.ITied | null> {
  const tied: AutoMovieKinematicsStatementMeasuring.ITied | string | null =
    followTie(movement, statement, undefined, second)?.(second, side) ?? null;
  return typeof tied === "string"
    ? {
        success: false,
        value: null,
        errors: [
          tellMeasured(
            statement,
            "missing",
            "A movement of all that the tie reads, from its begin on",
            tied,
            "Lay the movement of these bodies first.",
          ),
        ],
      }
    : { success: true, value: tied };
}
