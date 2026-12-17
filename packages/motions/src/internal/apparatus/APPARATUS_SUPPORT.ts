import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import type { AutoMovieMotionHumanApparatus } from "../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import { SUSPENDED } from "./SUSPENDED";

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

/** One pair of bilateral contacts and its legal cuts. */
export interface IApparatusSupport {
  /** The limb that bears on each side. */
  effector: "hand" | "foot";

  /** Whether it grips or bears. */
  kind: "grip" | "bear";

  /** The base the hold ends on; read from the contacts when absent. */
  ends?: IAutoMovieMotionHumanBase.Kind;

  /** The cuts out of the hold. */
  interrupts: IAutoMovieMotionHumanPreparedCuts;
}
