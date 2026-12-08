import type { IAutoMovieMotionHumanGrip } from "@automovie/interface";

import type { IMechanismRow } from "./IMechanismRow";

export const MECHANISMS: Readonly<
  Record<IAutoMovieMotionHumanGrip.IMechanism["type"], IMechanismRow>
> = {
  press: { kind: "button", duration: "drive.press" },
  turn: { kind: "knob", duration: "drive.turn" },
  slide: { kind: "slider", duration: "drive.slide" },
  swing: { kind: "hinge", duration: "drive.swing" },
};
