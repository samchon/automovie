import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IAskedDuration } from "./IAskedDuration";
import type { IPassState } from "./IPassState";
import { addressKey } from "./addressKey";
import { durationKeys } from "./durationKeys";
import { momentKeys } from "./momentKeys";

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
  readonly state: IPassState;
  readonly passed: Pick<ReadonlySet<string>, "has">;
  readonly begin: number;
}): IPassState {
  const { from, to, state, passed, begin } = props;
  const old: readonly string[] = momentKeys(from);
  const keys: readonly string[] = momentKeys(to);
  const moments: ReadonlyMap<string, number> = new Map(
    keys.map((key, moment) => [key, moment]),
  );
  const statements: ReadonlyMap<string, number> = new Map(
    to.statements.map(({ address }, statement) => [
      addressKey(address),
      statement,
    ]),
  );
  const bodies: ReadonlyMap<string, number> = new Map(
    to.bodies.map(({ id }, body) => [id, body]),
  );

  const limits: Map<string, readonly IAskedDuration[]> = new Map();
  for (const [step, asked] of state.limits) {
    const [body, moment] = step.split("/").map(Number) as [number, number];
    const mover: number | undefined = bodies.get(from.bodies[body]!.id);
    const start: number | undefined = passed.has(old[moment]!)
      ? begin
      : moments.get(old[moment]!);
    const kept: readonly IAskedDuration[] = asked.flatMap(carry);
    if (mover === undefined || start === undefined || kept.length === 0)
      continue;
    const name: string = `${mover}/${start}`;
    limits.set(name, [...(limits.get(name) ?? []), ...kept]);
  }
  const named: readonly string[] = durationKeys(from, old);
  const durations: ReadonlyMap<string, number> = new Map(
    durationKeys(to, keys).map((key, duration) => [key, duration]),
  );
  return {
    durations: state.durations.flatMap(carry),
    limits,
    wanted: state.wanted.flatMap((one) => {
      const duration: number | undefined = durations.get(named[one.duration]!);
      return duration === undefined ? [] : [{ ...one, duration }];
    }),
    counts: new Map(),
  };

  function carry(one: IAskedDuration): readonly IAskedDuration[] {
    const { bound, statement }: IAskedDuration = one;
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
      : statements.get(addressKey(from.statements[statement]!.address));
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
