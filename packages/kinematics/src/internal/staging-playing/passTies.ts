import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagedState,
} from "@automovie/interface";

import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { AutoMovieKinematicsTieCarrying } from "../../services/AutoMovieKinematicsTieCarrying";

/**
 * What the ties remember when the next leg begins: what a change there has set, and for every other body
 * what its movement up to there has left.
 *
 * @param props.state The movement at the end of the leg.
 */
export function passTies(props: {
  readonly staging: Pick<IAutoMovieResolvedStaging, "staging" | "bodies">;
  readonly ties: AutoMovieKinematicsStepPlaying.ILegTies;
  readonly decision: Pick<AutoMovieKinematicsStepPlaying.IDecision, "ties">;
  readonly state: IAutoMovieStagedState;
}): AutoMovieKinematicsStepPlaying.ILegTies {
  const { staging: { staging, bodies }, ties, state } = props;
  const { ties: changed = [] } = props.decision;
  const changes: AutoMovieKinematicsStepPlaying.ILegTies["changes"] = [
    ...ties.changes,
    ...changed,
  ];
  return {
    changes,
    isRead: false,
    states: new Map(
      bodies.flatMap((body, number) => {
        const known = ties.states.get(body.id);
        if (known === undefined) return [];
        const last = changes.filter((one) => one.body === body.id).at(-1);
        if (last !== undefined && (last.stays || changed.includes(last)))
          return [[body.id, last.states] as const];
        const { sample } = state.bodies[number]!;
        return [
          [
            body.id,
            sample.type === "present"
              ? AutoMovieKinematicsTieCarrying.carry(body, known, sample.values, staging.tolerance)
              : known,
          ] as const,
        ];
      }),
    ),
  };
}
