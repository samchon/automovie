import type { IAutoMovieHumanFootColumnLaw, IAutoMovieHumanFootGuide } from "@automovie/interface";
import { Singleton } from "tstl";
import { HUMAN_FOOT_COLUMN_KNOTS } from "./HUMAN_FOOT_COLUMN_KNOTS";
import { humanFootColumnLawPlan } from "../foot-column-law/humanFootColumnLawPlan";


/**
 * A border's plan law through its knots.
 * Parameter which: The border.
 * Returns: The law, built on first use.
 */
export function humanFootColumnLaw(
  which: "lateral" | "medial",
): Singleton<IAutoMovieHumanFootColumnLaw.IPlan> {
  return new Singleton(
    (): IAutoMovieHumanFootColumnLaw.IPlan =>
      humanFootColumnLawPlan(
        HUMAN_FOOT_COLUMN_KNOTS[which].map(
          (q: IAutoMovieHumanFootGuide.IFanKnot): number => q[4],
        ),
        HUMAN_FOOT_COLUMN_KNOTS[which].map(
          (q: IAutoMovieHumanFootGuide.IFanKnot): number => q[1],
        ),
        HUMAN_FOOT_COLUMN_KNOTS[which].map(
          (q: IAutoMovieHumanFootGuide.IFanKnot): number => q[2],
        ),
      ),
  );
}
