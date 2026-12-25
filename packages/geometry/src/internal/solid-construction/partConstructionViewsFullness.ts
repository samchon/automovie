import type {
  IAutoMovieConstructionFullness,
  IAutoMovieConstructionOutline,
} from "@automovie/interface";

import type { IAutoMovieViewPart } from "../../geometry/loft/IAutoMovieViewPart";
import { partConstructionViewsLength } from "./partConstructionViewsLength";
import { partConstructionViewsShare } from "./partConstructionViewsShare";

/** Convert a fullness to the operator's records. */
export function partConstructionViewsFullness(
  f: IAutoMovieConstructionFullness,
): IAutoMovieViewPart.IFullness {
  function quarters(
    q: [
      IAutoMovieConstructionOutline,
      IAutoMovieConstructionOutline,
      IAutoMovieConstructionOutline,
      IAutoMovieConstructionOutline,
    ],
  ): IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IOutline> {
    return [
      partConstructionViewsShare(q[0]),
      partConstructionViewsShare(q[1]),
      partConstructionViewsShare(q[2]),
      partConstructionViewsShare(q[3]),
    ];
  }
  switch (f.type) {
    case "girth":
      return {
        kind: "girth",
        girth: partConstructionViewsLength(f.girth),
        ...(f.departures === null
          ? {}
          : { departures: quarters(f.departures) }),
      };
    case "shoulder":
      return {
        kind: "shoulder",
        shoulder: partConstructionViewsShare(f.shoulder),
        ...(f.departures === null
          ? {}
          : { departures: quarters(f.departures) }),
      };
    case "top":
      return { kind: "top", shoulders: quarters(f.shoulders) };
  }
}
