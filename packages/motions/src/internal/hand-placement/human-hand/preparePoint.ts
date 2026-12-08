import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

import { prepareHumanHandFramePoint } from "../../hand-frame/prepareHumanHandFramePoint";
import { digital as humanHandDigital } from "./digital";
import { prepareFrameRead } from "./prepareFrameRead";
import { prepareOffset as humanHandPrepareOffset } from "./prepareOffset";

/**
 * Prepare fixed body/side/surface/form point geometry; current bones return
 * fresh points, while digits keep complete original frame seating.
 */
export function preparePoint(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  form: IAutoMovieMotionHumanHand.Shape = "relaxed",
): ReturnType<typeof prepareHumanHandFramePoint> {
  if (humanHandDigital(surface)) {
    const { read } = prepareFrameRead(body, side, surface, form);
    return (bones) => read(bones).point;
  }
  return prepareHumanHandFramePoint(
    side,
    humanHandPrepareOffset(body, side, surface, form),
  );
}
