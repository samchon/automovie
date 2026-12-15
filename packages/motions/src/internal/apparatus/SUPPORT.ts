import type { AutoMovieMotionHumanApparatus } from "../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import type { ISupport } from "./ISupport";
import { SUSPENDED } from "./SUSPENDED";

/** Contact modes for each fixture. */
export const SUPPORT: Readonly<
  Record<AutoMovieMotionHumanApparatus.Apparatus, ISupport>
> = {
  bar: SUSPENDED,
  rings: SUSPENDED,
  pommel: { effector: "hand", kind: "bear", interrupts: {} },
  beam: {
    effector: "foot",
    kind: "bear",
    interrupts: {
      any: [
        {
          window: { start: "held", end: 1 },
          kind: "inertialize",
          entry: 0,
          keep: ["stanceFoot"],
        },
      ],
    },
  },
};
