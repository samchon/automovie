import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanDressing } from "../../templates/everyday/dressing/AutoMovieMotionHumanDressing";
import { SEPARATING_ZIP } from "./SEPARATING_ZIP";

/** Work both sliders in turn and hold the stop the direction ends at. */
export function prepareSeparatingZipAction(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanDressing.ISeparatingZip>,
): ReturnType<typeof SEPARATING_ZIP> {
  const {
    approach,
    firstStroke,
    secondStroke,
    settle,
    ...zip
  }: AutoMovieMotionHumanDressing.ISeparatingZip = context.params;
  return SEPARATING_ZIP(context, {
    timing: {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: "first", length: firstStroke, fixed: true, event: false },
        { name: "transfer", length: secondStroke, fixed: true, event: false },
        { name: "finish", length: settle, fixed: true, event: false },
      ],
      names: { end: "relax" },
    },
    operands: [
      {
        type: "handSeparatingZip",
        props: {
          ...zip,
          start: "start",
          first: "first",
          transfer: "transfer",
          finish: "finish",
        },
      },
    ],
    decisive: zip.direction === "close" ? "zipClosed" : "pinRemoved",
  });
}
