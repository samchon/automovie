import type { IAutoMovieMotionHumanBody, AutoMovieHumanSide, IAutoMovieMotionHumanHand } from "@automovie/interface";
import { prepareReadHumanHandFrame } from "../../hand-frame/prepareReadHumanHandFrame";

import { prepareOffset as humanHandPrepareOffset } from "./prepareOffset";
import { digital as humanHandDigital } from "./digital";

/** Bind the same bone demand and world projection for a canonical pose. */
export function prepareFrameRead(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  form: IAutoMovieMotionHumanHand.Shape,
): ReturnType<typeof prepareReadHumanHandFrame> {
  return prepareReadHumanHandFrame(
    body,
    side,
    surface,
    (): IAutoMovieMotionHumanHand.IFrame =>
      humanHandPrepareOffset(body, side, surface, form)(),
    humanHandDigital(surface),
  );
}
