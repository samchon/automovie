import type { IAutoMovieMotionHumanGrip } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import type { IDriven } from "./IDriven";

/**
 * A mechanism's signed amount in its unit: a press's or a slide's metres, a
 * turn's or a swing's degrees; a press with no travel takes the articulation's
 * own.
 */
export function mechanismAmount(
  mechanism: IAutoMovieMotionHumanGrip.IMechanism,
  driven: IDriven | undefined,
): number {
  switch (mechanism.type) {
    case "press": {
      const travel: number | undefined =
        mechanism.travel ?? driven?.declared?.travel;
      if (travel === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "mechanism.travel",
          value: null,
          reason:
            "the press names no travel and its target's articulation states none",
          fix: "give the press's travel in metres",
        });
      return travel;
    }
    case "slide":
      return mechanism.travel;
    case "turn":
    case "swing":
      return mechanism.angle;
  }
}
