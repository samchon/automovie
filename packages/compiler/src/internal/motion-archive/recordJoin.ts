import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieStagedState,
  IAutoMovieStagingContinuation,
} from "@automovie/interface";

import { evaluateEnvironmentAxisChanges } from "../staging-compilation/evaluateEnvironmentAxisChanges";
import { readJoin } from "./readJoin";

/**
 * Keep the incoming state and its findings for consumers of this join.
 *
 * The writer versions playback data, including the curve bytes and tie changes.
 * Coverage can differ independently. A motion without a version has to supply
 * the actual left limit on each lookup. Neither key retains a track or history.
 */
export function recordJoin(records: IAutoMovieCompilerRecords): (
  context: IAutoMovieCompilerQueryContext,
  continues: IAutoMovieStagingContinuation | undefined,
) => IJoin {
  const ask = records.record<IIncoming, IKeptJoin, never, IKeptJoin>({
    name: "stagingCompilation.join",
    // Held by the session alone. In a stored result it would stand for the earlier motion,
    // whose change behind the join must leave that result right.
    opaque: true,
    key: ({ key }) => key,
    compute(_context, { motion, second, sample }) {
      const { state, findings } = sample ?? readJoin({ motion, second });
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
    const { motion, second } = continues;
    const { bodies, relations, findings } = ask(context, incoming(context, { motion, second })).value;
    const { start, end } = motion.interval;
    const effectiveSecond: number =
      second >= start ? Math.min(second, end) : start;
    const carriedEnv = motion.environmentStates
      ? evaluateEnvironmentAxisChanges.sampleState(
          motion.environmentStates,
          effectiveSecond,
        )?.choices
      : undefined;
    return {
      state: {
        bodies: bodies.map((body, index) => ({
          ...body,
          rig: motion.bodies[index]!.rig,
        })),
        relations,
        ...(carriedEnv ? { environmentStates: carriedEnv } : {}),
      },
      findings,
    };
  };
}

/** Read each structural version once. An absent version requires the actual state. */
function incoming(
  context: IAutoMovieCompilerQueryContext,
  { motion, second }: IAutoMovieStagingContinuation,
): IIncoming {
  const digest: string = motion.digest;
  if (digest) {
    const work = context.work?.();
    const versions: [string, string][] = [];
    for (const { id, rig } of motion.bodies) {
      work?.debit("dependencies");
      const version = rig.structure ?? rig.digest;
      if (!version) break;
      versions.push([id, version]);
    }
    if (versions.length === motion.bodies.length)
      return {
        motion,
        second,
        key: [motion.staging, digest, second, motion.interval, motion.unread, versions],
      };
  }
  const sample = context.service("stagingCompilation.incoming", readJoin, { motion, second });
  return { motion, second, sample, key: [null, second, context.digest(sample)] };
}

type IJoin = ReturnType<typeof readJoin>;

interface IIncoming extends IAutoMovieStagingContinuation {
  readonly key: readonly unknown[];
  readonly sample?: IJoin;
}

interface IKeptJoin extends Pick<IAutoMovieStagedState, "relations"> {
  readonly bodies: readonly Omit<IAutoMovieStagedState.IBody, "rig">[];
  readonly findings: IJoin["findings"];
}
