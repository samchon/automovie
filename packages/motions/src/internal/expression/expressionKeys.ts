import type { IAutoMovieStagingValue } from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { AutoMovieMotionPosture } from "../../primitives/pose/AutoMovieMotionPosture";
import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import type { IWorn } from "./IWorn";
import { valuesOf } from "./valuesOf";

/** Rise from rest, hold the stated values and return along the same channels. */
export function expressionKeys(
  body: IAutoMovieMotionBody,
  shown: IWorn,
  there: AutoMovieMotionWhen,
  leaves: AutoMovieMotionWhen,
  gone: AutoMovieMotionWhen,
): AutoMovieMotionPosture.IPlay["keys"] {
  const full = valuesOf(body, shown);
  const rest = full.map((value) => ({ ...value, value: 0 })) as [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]];
  return [
    { when: 0, values: rest },
    { when: there, values: full },
    { when: leaves, values: full },
    { when: gone, values: rest },
  ];
}
