import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
} from "@automovie/interface";

import { AutoMovieMotionFrame } from "../../templates/AutoMovieMotionFrame";
import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { leaning } from "../statement/leaning";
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
        place: AutoMovieMotionFrame.on(body, `${side}MiddleProximal`),
        attitude: AutoMovieMotionFrame.beside(
          AutoMovieMotionFrame.on(body, `${side}Palm`),
          undefined,
          leaning({ pitch: -90 }),
        ),
      };
    case "FistBottom":
      return {
        type: "aligned",
        place: AutoMovieMotionFrame.on(body, `${side}LittleProximal`),
        attitude: AutoMovieMotionFrame.on(body, `${side}Palm`),
      };
    case "forehead":
      return AutoMovieMotionFrame.on(body, end);
    case "Palm":
    case "HandBack":
    case "Elbow":
    case "Knee":
    case "Shin":
    case "Heel":
    case "Sole":
    case "ToePads":
      return AutoMovieMotionFrame.on(body, `${side}${end}`);
  }
}
