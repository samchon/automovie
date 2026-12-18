import type { AutoMovieMotionHumanApparatus } from "../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import { SUSPENDED } from "./SUSPENDED";
import type { IApparatusSupport } from "./IApparatusSupport";

/** What bears on each apparatus, the base it leaves and the cuts it allows. */
export const APPARATUS_SUPPORT: Readonly<
  Record<AutoMovieMotionHumanApparatus.Apparatus, IApparatusSupport>
> = {
  bar: SUSPENDED,
  rings: SUSPENDED,
  pommel: { effector: "hand", kind: "bear", interrupts: {} },
  beam: {
    effector: "foot",
    kind: "bear",
    ends: "standing",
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
