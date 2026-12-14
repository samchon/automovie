import type { IAutoMovieRenderBudget, IAutoMovieRenderInventory, IAutoMovieRenderTarget } from "@automovie/interface";
import { AutoMovieCoreRenderTarget } from "../../../render/AutoMovieCoreRenderTarget";

/**
 * Evaluate an inventory against a fixed empty semantic palette and the caller's
 * sealed target.
 */
export function evaluateRenderBudgetFixture(
  inventory: IAutoMovieRenderInventory,
  budget: IAutoMovieRenderBudget | null,
  target: IAutoMovieRenderTarget,
  maxContributors?: number,
): ReturnType<typeof AutoMovieCoreRenderTarget.evaluateAutoMovieRenderBudget> {
  return AutoMovieCoreRenderTarget.evaluateAutoMovieRenderBudget({
    inventory,
    budget,
    mask: {
      version: 2,
      protocol: "automovie.semantic-mask.v2",
      background: "#000000",
      entries: [],
      unaddressed: [],
      digest: `sha256:${"0".repeat(64)}`,
    },
    target,
    maxContributors,
  });
}
