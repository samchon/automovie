import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IKneelKey } from "./IKneelKey";
import type { IPair } from "./prepare-kneel-phases/IPair";
import type { IPhase } from "./prepare-kneel-phases/IPhase";
import { prepareKneelFoot } from "./prepareKneelFoot";
import { prepareKneelFootTurn } from "./prepareKneelFootTurn";
import { prepareKneelTravel } from "./prepareKneelTravel";

/**
 * Prepare the two foot trajectories and fixed root line or seated-back arc for each
 * existing kneeling phase. The clock and body solves retain their owners.
 * Parameter body: The unchanged body used by every phase.
 * Parameter keys: The immutable solved authored keys.
 * Parameter phases: Ordered intervals indexing those keys.
 * Parameter clearance: The original swinging-foot clearance, metres.
 * Parameter pivot: The fixed knee pivot for seated-back arcs, world metres.
 * Parameter sitBack: Whether the route includes the seated-back key at index four.
 * Returns: Geometry readers in the same phase order, with no time state.
 */
export function prepareKneelPhases(
  body: IAutoMovieMotionHumanBody,
  keys: readonly IKneelKey[],
  phases: readonly IPair[],
  clearance: number,
  pivot: IAutoMovieVector3,
  sitBack: boolean,
): IPhase[] {
  const travel: (time: number) => number = prepareKneelTravel(clearance);
  return phases.map((phase: IPair): IPhase => {
    const from: IKneelKey = keys[phase.from]!;
    const to: IKneelKey = keys[phase.to]!;
    return {
      feet: {
        left: prepareKneelFoot(
          body,
          "left",
          from.feet.left,
          to.feet.left,
          clearance,
          travel,
        ),
        right: prepareKneelFoot(
          body,
          "right",
          from.feet.right,
          to.feet.right,
          clearance,
          travel,
        ),
      },
      root:
        phase.from !== phase.to && phase.from + phase.to <= 3
          ? undefined
          : sitBack && Math.max(phase.from, phase.to) === 4
            ? prepareKneelFootTurn(pivot, from.root, to.root)
            : AutoMovieEngineVector3.prepareLerp(from.root, to.root),
    };
  });
}
