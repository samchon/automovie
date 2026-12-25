import type { AutoMovieBodySide, IAutoMovieFrameReference } from "@automovie/interface";

import type { IAutoMovieMotionBody } from "../../primitives/act/IAutoMovieMotionBody";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import { turnedBy } from "../statement/turnedBy";
import { limbsOf } from "../whole-body/limbsOf";
import { outOf } from "../whole-body/outOf";
import type { IBlow } from "./IBlow";

/** What a body strikes with on one side. The `+Y` of the knuckles runs the way the fist goes, and `FistBottom` is the side of the little finger. */
export function strikingEnd(body: IAutoMovieMotionBody, side: AutoMovieBodySide, end: IBlow.End): IAutoMovieFrameReference {
  const { legs } = limbsOf(body);
  switch (end) {
    case "Knuckles": return shifted(onPart(body, `${side}Palm`), legs({ y: -0.011, z: 0.053 }), turnedBy("x", 90));
    case "FistBottom": return shifted(onPart(body, `${side}Palm`), legs({ x: -0.048 * outOf(side), y: -0.011 }));
    case "forehead": return onPart(body, end);
    case "Palm":
    case "HandBack":
    case "Elbow":
    case "Knee":
    case "Shin":
    case "Heel":
    case "Sole":
    case "ToePads": return onPart(body, `${side}${end}`);
  }
}
