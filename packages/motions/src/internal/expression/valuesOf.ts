import type { IAutoMovieStagingValue } from "@automovie/interface";

import type { IAutoMovieMotionBody } from "../../primitives/act/IAutoMovieMotionBody";
import { bodyOf } from "../statement/bodyOf";
import type { IShown } from "./IShown";

/** What shows as values of a base of a body. */
export function valuesOf(body: IAutoMovieMotionBody, shown: IShown): readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] {
  const [first, ...others] = Object.entries(shown).map(([key, value]): IAutoMovieStagingValue => {
    const [of, axis] = key.split(".") as [string, string?];
    return { of: bodyOf.part(body, of), ...(axis === undefined ? {} : { axis }), value };
  });
  return [first!, ...others];
}
