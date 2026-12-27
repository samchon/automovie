import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
} from "@automovie/interface";

import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { leaning } from "../statement/leaning";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import type { IBlow } from "./IBlow";

/** What a body strikes with on one side. The `+Y` of the knuckles runs the way the fist goes, and `FistBottom` is the side of the little finger. */
export function strikingEnd(
  body: IAutoMovieMotionBody,
  side: AutoMovieBodySide,
  end: IBlow.End,
): IAutoMovieFrameReference {
  switch (end) {
    case "Knuckles":
      return {
        type: "aligned",
        place: onPart(body, `${side}MiddleProximal`),
        attitude: shifted(
          onPart(body, `${side}Palm`),
          undefined,
          leaning({ pitch: -90 }),
        ),
      };
    case "FistBottom":
      return {
        type: "aligned",
        place: onPart(body, `${side}LittleProximal`),
        attitude: onPart(body, `${side}Palm`),
      };
    case "forehead":
      return onPart(body, end);
    case "Palm":
    case "HandBack":
    case "Elbow":
    case "Knee":
    case "Shin":
    case "Heel":
    case "Sole":
    case "ToePads":
      return onPart(body, `${side}${end}`);
  }
}
