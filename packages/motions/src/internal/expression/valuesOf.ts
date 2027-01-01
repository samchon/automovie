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
      // Only the first dot separates the part from its axis. The axis can itself contain dots.
      const dot = key.indexOf(".");
      return dot < 0
        ? { of: bodyOf.part(body, key), value }
        : { of: bodyOf.part(body, key.slice(0, dot)), axis: key.slice(dot + 1), value };
    },
  );
  return [first!, ...others];
}
