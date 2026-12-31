import type {
  IAutoMovieFormationSlotMotion,
  IAutoMovieFormationSlotState,
} from "@automovie/interface";

import { IAutoMovieGeometryIdentityFormationSlotState } from "../../constants/IAutoMovieGeometryIdentityFormationSlotState";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { AutoMovieGeometryPopulationFormation } from "../../populationRuntime/AutoMovieGeometryPopulationFormation";
import type { IHeldFormationReader } from "./IHeldFormationReader";
import { boundFormationCueShare } from "./boundFormationCueShare";
import { boundFormationTurn } from "./boundFormationTurn";

/**
 * Bound what its own cues change on one member over a span.
 *
 * @param cues The cues behind the segments of `held`, in the same order.
 */
export function prepareFormationSlotVariation(
  cues: readonly IAutoMovieFormationSlotMotion[],
  held: Pick<IHeldFormationReader<unknown>, "passes">,
): AutoMovieGeometryPopulationFormation.IFormationSlotReader["variation"] {
  return (start, end) => {
    const passes = held.passes(start, end);
    if (passes.length === 0) return null;
    let offset: number = 0;
    let turn: number = 0;
    let switches: boolean = false;
    function add(
      from: IAutoMovieFormationSlotState,
      to: IAutoMovieFormationSlotState,
      share: number,
    ): void {
      offset += share * AutoMovieGeometryVector3.distance(from.offset, to.offset);
      turn += share * boundFormationTurn(from, to);
    }
    for (const pass of passes) {
      const cue: IAutoMovieFormationSlotMotion = cues[pass.index]!;
      if (pass.from === null) {
        const before: IAutoMovieFormationSlotState =
          cues[pass.index - 1]?.to ?? IAutoMovieGeometryIdentityFormationSlotState;
        add(before, cue.from, 1);
        if (before.present !== cue.from.present) switches = true;
      }
      add(cue.from, cue.to, boundFormationCueShare(cue, pass));
      // The state at the end of a cue takes over when it has passed.
      if (pass.to === null && cue.from.present !== cue.to.present) switches = true;
    }
    return { offset, turn, switches };
  };
}
