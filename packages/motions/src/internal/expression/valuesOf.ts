import type { IAutoMovieStagingValue } from "@automovie/interface";

import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { bodyOf } from "../statement/bodyOf";

/** What shows as values of a base of a body. */
export function valuesOf(
  body: IAutoMovieMotionBody,
  shown: Readonly<Record<string, IAutoMovieStagingValue["value"]>>,
): readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] {
  const [first, ...others] = Object.entries(shown).map(
    ([key, value]): IAutoMovieStagingValue => {
      const [of, axis] = key.split(".") as [string, string?];
      return {
        of: bodyOf.part(body, of),
        ...(axis === undefined ? {} : { axis }),
        value,
      };
    },
  );
  return [first!, ...others];
}
