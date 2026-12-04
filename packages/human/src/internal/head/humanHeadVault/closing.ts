import type { IAutoMovieHumanHeadLayout } from "@automovie/interface";

import { cranialBack } from "./cranialBack";
import { vaultPower } from "./vaultPower";

export function closing(plan: IAutoMovieHumanHeadLayout): number {
  const g: number = plan.landmarks.glabella[1];

  return vaultPower(
    plan.length / 2 + cranialBack(plan, g),
    plan.breadth,
    plan.tape,
  );
}
