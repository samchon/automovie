import type { IAutoMovieHumanHeadNoseBase, IAutoMovieHumanHeadPrior } from "@automovie/interface";

import { line } from "./line";
import { filleted } from "./filleted";

export function floor(
  plan: IAutoMovieHumanHeadNoseBase.IInput,
  face: Pick<IAutoMovieHumanHeadPrior.IFace, "underside">,
  y: number,
  a: number,
): number {
  const [base, fall] = line(plan, face, a);
  return filleted(
    (y - base) / Math.hypot(1, fall),
    plan.columella,
    plan.round,
  );
}
