import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanFingerActs } from "../../templates/interaction/handling/AutoMovieMotionHumanFingerActs";
import { PAGE_TURN } from "./PAGE_TURN";

/** Pinch the page's edge, swing the page on its hinge and let it go. */
export function fingerActsTurnPage(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.ITurnPage>,
): ReturnType<typeof PAGE_TURN> {
  const { book, side, angle }: AutoMovieMotionHumanFingerActs.ITurnPage = context.params;
  return PAGE_TURN(context, {
    operands: [
      {
        type: "gripDrive",
        props: {
          target: { type: "site", entity: book, site: "page-edge" },
          effector: { type: "hand", side, surface: "grip" },
          mechanism: { type: "swing", angle },
          time: "pageHeld",
          holdEnd: "pageTurned",
          end: "end",
        },
      },
    ],
  });
}
