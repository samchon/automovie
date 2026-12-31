import type {
  IAutoMovieFormationMotion,
  IAutoMovieFormationMotionState,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";
import type { IHeldFormationReader } from "./IHeldFormationReader";
import { boundFormationCueShare } from "./boundFormationCueShare";
import { boundFormationTurn } from "./boundFormationTurn";

/**
 * Bound what the cues of a unit change over a span.
 *
 * @param cues The cues behind the segments of `held`, in the same order.
 * @param identity The state before the first cue.
 */
export function prepareFormationMotionVariation(
  cues: readonly IAutoMovieFormationMotion[],
  held: Pick<IHeldFormationReader<unknown>, "passes">,
  identity: IAutoMovieFormationMotionState,
): AutoMovieGeometryPopulationFormation.IFormationMotionReader["variation"] {
  return (start, end) => {
    const passes = held.passes(start, end);
    if (passes.length === 0) return null;
    let translation: number = 0;
    let turn: number = 0;
    let lateral: number = 0;
    let depth: number = 0;
    let rearranges: boolean = false;
    function add(
      from: IAutoMovieFormationMotionState,
      to: IAutoMovieFormationMotionState,
      share: number,
    ): void {
      translation += share *
        AutoMovieGeometryVector3.distance(from.translation, to.translation);
      turn += share * boundFormationTurn(from, to);
      lateral += share * Math.abs(to.spacingScale.lateral - from.spacingScale.lateral);
      depth += share * Math.abs(to.spacingScale.depth - from.spacingScale.depth);
    }
    for (const pass of passes) {
      const cue: IAutoMovieFormationMotion = cues[pass.index]!;
      // A cue that takes over can jump from the state held before it.
      if (pass.from === null)
        add(cues[pass.index - 1]?.to ?? identity, cue.from, 1);
      add(cue.from, cue.to, boundFormationCueShare(cue, pass));
      if (cue.layout !== undefined) rearranges = true;
    }
    return { translation, turn, lateral, depth, rearranges };
  };
}
