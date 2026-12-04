import type { IAutoMovieHumanFootColumnLaw, IAutoMovieHumanFootGuide } from "@automovie/interface";
import { Singleton } from "tstl";
import { AutoMovieHumanFootColumnLaw } from "../../../generation/AutoMovieHumanFootColumnLaw";

import { KNOTS } from "./types/KNOTS";

/*
 * A border's plan law through its knots.
 * Parameter which: The border.
 * Returns: The law, built on first use.
 */
export function law(
  which: "lateral" | "medial",
): Singleton<IAutoMovieHumanFootColumnLaw.IPlan> {
  return new Singleton(
    (): IAutoMovieHumanFootColumnLaw.IPlan =>
      AutoMovieHumanFootColumnLaw.plan(
        KNOTS[which].map(
          (q: IAutoMovieHumanFootGuide.IFanKnot): number => q[4],
        ),
        KNOTS[which].map(
          (q: IAutoMovieHumanFootGuide.IFanKnot): number => q[1],
        ),
        KNOTS[which].map(
          (q: IAutoMovieHumanFootGuide.IFanKnot): number => q[2],
        ),
      ),
  );
}
