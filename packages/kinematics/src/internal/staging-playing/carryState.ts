import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { AutoMovieKinematicsTimeSetting } from "../../services/AutoMovieKinematicsTimeSetting";

/**
 * Write what earlier rounds have found in the numbers of a new reading.
 *
 * A bound goes when one of its moments does not exist any more, and when both have passed. The
 * rounds count anew, because a new leg has new steps. A step that began at a moment which has
 * passed goes on from the begin of the leg, so its bounds stand under that name.
 *
 * @param props.from The reading in which the state speaks.
 * @param props.to The new reading.
 * @param props.passed The keys of the moments that have passed.
 * @param props.begin Number of the moment in the new reading at which the leg begins.
 */
export function carryState(props: {
  readonly from: IAutoMovieResolvedStaging;
  readonly to: IAutoMovieResolvedStaging;
  readonly state: AutoMovieKinematicsStepPlaying.IPassState;
  readonly passed: Pick<ReadonlySet<string>, "has">;
  readonly begin: number;
}): AutoMovieKinematicsStepPlaying.IPassState {
  const { from, to, state, passed, begin } = props;
  const old: readonly string[] = AutoMovieKinematicsStagingNaming.nameMoments(
    from,
  );
  const keys: readonly string[] = AutoMovieKinematicsStagingNaming.nameMoments(
    to,
  );
  const moments: ReadonlyMap<string, number> = new Map(
    keys.map((key, moment) => [key, moment]),
  );
  const statements: ReadonlyMap<string, number> = new Map(
    to.statements.map(({ address }, statement) => [
      AutoMovieKinematicsStagingNaming.nameAddress(address),
      statement,
    ]),
  );
  const bodies: ReadonlyMap<string, number> = new Map(
    to.bodies.map(({ id }, body) => [id, body]),
  );

  const limits: Map<string, readonly AutoMovieKinematicsTimeSetting.IAskedDuration[]> = new Map();
  for (const [step, asked] of state.limits) {
    const [body, moment] = step.split("/").map(Number) as [number, number];
    const mover: number | undefined = bodies.get(from.bodies[body]!.id);
    const start: number | undefined = passed.has(old[moment]!)
      ? begin
      : moments.get(old[moment]!);
    const kept: readonly AutoMovieKinematicsTimeSetting.IAskedDuration[] = asked.flatMap(
      carry,
    );
    if (mover === undefined || start === undefined || kept.length === 0)
      continue;
    const name: string = `${mover}/${start}`;
    limits.set(name, [...(limits.get(name) ?? []), ...kept]);
  }
  const named: readonly string[] = AutoMovieKinematicsStagingNaming.nameDurations(
    from,
    old,
  );
  const durations: ReadonlyMap<string, number> = new Map(
    AutoMovieKinematicsStagingNaming.nameDurations(to, keys).map(
      (key, duration) => [key, duration],
    ),
  );
  return {
    durations: state.durations.flatMap(carry),
    limits,
    wanted: state.wanted.flatMap((one) => {
      const duration: number | undefined = durations.get(named[one.duration]!);
      return duration === undefined ? [] : [{ ...one, duration }];
    }),
    counts: new Map(),
    // A loose thing keeps in every leg what it was grouped with.
    ...(state.reached !== undefined && { reached: carryReached(state.reached) }),
  };

  function carryReached(
    reached: NonNullable<AutoMovieKinematicsStepPlaying.IPassState["reached"]>,
  ): typeof reached {
    const carried: (typeof reached)[number][] = to.bodies.map(() => undefined);
    for (const [body, { id }] of from.bodies.entries()) {
      const next: number | undefined = bodies.get(id);
      if (next !== undefined) carried[next] = reached[body];
    }
    return carried;
  }

  function carry(
    one: AutoMovieKinematicsTimeSetting.IAskedDuration,
  ): readonly AutoMovieKinematicsTimeSetting.IAskedDuration[] {
    const { bound, statement }: AutoMovieKinematicsTimeSetting.IAskedDuration = one;
    const [first, last]: readonly [string, string] = [
      old[bound.from]!,
      old[bound.to]!,
    ];
    const start: number | undefined = moments.get(first);
    const end: number | undefined = moments.get(last);
    if (
      start === undefined ||
      end === undefined ||
      (passed.has(first) &&
      passed.has(last))
    )
      return [];
    const number: number | undefined = statement === -1
      ? -1
      : statements.get(
          AutoMovieKinematicsStagingNaming.nameAddress(
            from.statements[statement]!.address,
          ),
        );
    return number === undefined
      ? []
      : [
          {
            ...one,
            bound: { ...bound, from: start, to: end },
            statement: number,
          },
        ];
  }
}
