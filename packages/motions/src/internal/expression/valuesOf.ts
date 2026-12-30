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
      const [of, ...axis] = key.split(".");
      return {
        of: bodyOf.part(body, of!),
        ...(axis.length === 0 ? {} : { axis: axis.join(".") }),
        value,
      };
    },
  );
  return [first!, ...others];
}
