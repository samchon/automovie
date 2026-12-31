import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieStagedState,
  IAutoMovieStagingContinuation,
} from "@automovie/interface";

import { evaluateEnvironmentAxisChanges } from "../staging-compilation/evaluateEnvironmentAxisChanges";
import { readJoin } from "./readJoin";

/**
 * Make the join one computation of the session. Every request that goes on from the same
 * second of the same motion reads one state and hears the same findings.
 *
 * Compare the playback inputs even when two callers supply the same digest.
 * Picture history is attached after compilation and is never sampled by the
 * state reader. Keep it out of the key so a chain does not copy every prefix.
 */
export function recordJoin(records: IAutoMovieCompilerRecords): (
  context: IAutoMovieCompilerQueryContext,
  continues: IAutoMovieStagingContinuation | undefined,
) => IJoin {
  const ask = records.record<IAutoMovieStagingContinuation, IKeptJoin, never, IKeptJoin>({
    name: "stagingCompilation.join",
    // Held by the session alone. In a stored result it would stand for the earlier motion,
    // whose change behind the join must leave that result right.
    opaque: true,
    key: ({ motion, second }) => [motion, second],
    compute(_context, continues) {
      const { state, findings }: IJoin = readJoin(continues);
      return {
        success: true,
        value: {
          bodies: state!.bodies.map(({ rig: _rig, ...body }) => body),
          relations: state!.relations,
          findings,
        },
      };
    },
  });
  return (context, continues) => {
    if (!continues) return readJoin(continues);
    // A retained record can own its input as well as its key. Keep the
    // caller's chain out of both, including on a miss or a later revalidation.
    const { history: _history, ...motion } = continues.motion;
    const { bodies, relations, findings }: IKeptJoin = ask(context, {
      motion,
      second: continues.second,
    }).value;
    const { start, end } = continues.motion.interval;
    const effectiveSecond: number =
      continues.second >= start ? Math.min(continues.second, end) : start;
    const carriedEnv = continues.motion.environmentStates
      ? evaluateEnvironmentAxisChanges.sampleState(
          continues.motion.environmentStates,
          effectiveSecond,
        )?.choices
      : undefined;
    return {
      state: {
        bodies: bodies.map((body, index) => ({
          ...body,
          rig: continues.motion.bodies[index]!.rig,
        })),
        relations,
        ...(carriedEnv ? { environmentStates: carriedEnv } : {}),
      },
      findings,
    };
  };
}

type IJoin = ReturnType<typeof readJoin>;

interface IKeptJoin extends Pick<IAutoMovieStagedState, "relations"> {
  readonly bodies: readonly Omit<IAutoMovieStagedState.IBody, "rig">[];
  readonly findings: IJoin["findings"];
}
