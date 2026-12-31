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
  const lastByBody = new Map<
    string,
    AutoMovieKinematicsStepPlaying.ILegTies["changes"][number]
  >();
  for (const one of changes) lastByBody.set(one.body, one);
  const changedSet = new Set(changed);
  return {
    changes,
    isRead: false,
    states: new Map(
      bodies.flatMap((body, number) => {
        const known = ties.states.get(body.id);
        if (known === undefined) return [];
        const last = lastByBody.get(body.id);
        if (last !== undefined && (last.stays || changedSet.has(last)))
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
