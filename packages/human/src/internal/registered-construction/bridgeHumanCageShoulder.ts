import type { IAutoMovieSolidSurface } from "@automovie/interface";

import type { IHumanCage } from "./IHumanCage";
import { bridgeHumanCageBranch } from "./bridgeHumanCageBranch";

export function bridgeHumanCageShoulder(
  cage: IHumanCage,
  trunk: IAutoMovieSolidSurface,
  arm: IAutoMovieSolidSurface,
  port: number[],
  first: number[],
): void {
  bridgeHumanCageBranch(cage, trunk, arm, port, first, "shoulder");
}
