import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import type { AutoMovieMotionHumanExpression } from "../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import { LOWER_BACK_TURN } from "./pain-clutch/LOWER_BACK_TURN";
import { PAIN } from "./pain-clutch/PAIN";
import type { PainInstant } from "./pain-clutch/PainInstant";

export function preparePainContact(
  site: AutoMovieMotionHumanExpression.PainSite,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanOperand<PainInstant> {
  return site === "back"
    ? {
        type: "handBack",
        props: {
          side,
          site: "lowerBack",
          contact: "clutch",
          release: "unwind",
          back: "end",
          elbow: { type: "preset", preset: "behind" },
          turn: LOWER_BACK_TURN[side],
        },
      }
    : {
        type: "gripOn",
        props: {
          side,
          target: { type: "site", site: PAIN[site].regions[side] },
          time: "clutch",
          release: "unwind",
          back: "end",
        },
      };
}
