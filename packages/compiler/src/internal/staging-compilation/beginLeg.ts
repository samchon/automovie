import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IFoundTouch } from "./IFoundTouch";
import type { IHappened } from "./IHappened";
import type { ILegAsked } from "./ILegAsked";
import type { IOpenedLeg } from "./IOpenedLeg";
import type { IStepsBegin } from "./IStepsBegin";
import type { ITimed } from "./ITimed";
import type { IWorld } from "./IWorld";
import { addressKey } from "./addressKey";
import { carryTouches } from "./carryTouches";
import { playEarlier } from "./playEarlier";
import { unopened } from "./unopened";
import { worldName } from "./worldName";

/**
 * Tell from where the steps of a leg go on, for the declared movement and for each one beside it.
 *
 * A movement for which nobody has asked before is played up to here first, once for the whole leg.
 */
export function beginLeg(asked: ILegAsked): IStepsBegin {
  const { leg: { second } } = asked;
  const played: Map<string, IAutoMovieStagingResult<IWorld>> = new Map();
  const playBefore = (
    world: string,
    { statements }: IAutoMovieResolvedStaging,
    silent: ReadonlySet<number>,
  ): IAutoMovieStagingResult<IWorld> => {
    const known: IAutoMovieStagingResult<IWorld> | undefined = played.get(
      world,
    );
    if (known !== undefined) return known;
    const before: IAutoMovieStagingResult<IWorld> = playEarlier(
      asked,
      new Set(
        Array.from(silent, (number) => addressKey(statements[number]!.address)),
      ),
    );
    played.set(world, before);
    return before;
  };
  const answer = (
    opened: IOpenedLeg | null,
  ): IAutoMovieStagingResult<IOpenedLeg> =>
    opened === null ? unopened(second) : { success: true, value: opened };
  const beside = (silent: ReadonlySet<number>): IStepsBegin => ({
    happened: (staging): IAutoMovieStagingResult<IHappened> => {
      const world: string = worldName(staging, silent);
      const known: readonly IFoundTouch[] | null = asked.touched(world);
      if (known !== null)
        return { success: true, value: { second, touches: known } };
      if (asked.earlier.length === 0) return unopened(second);
      const before: IAutoMovieStagingResult<IWorld> = playBefore(world, staging, silent);
      if (!before.success) return before;
      const { touches, timed } = before.value;
      return { success: true, value: { second, touches: carryTouches({ touches, from: timed.staging, to: staging, second }) } };
    },
    open: (timed: ITimed) => {
      const world: string = worldName(timed.staging, silent);
      const known: IOpenedLeg | null = asked.open({ world, timed, requests: timed.requests });
      if (known !== null || asked.earlier.length === 0) return answer(known);
      const before: IAutoMovieStagingResult<IWorld> = playBefore(world, timed.staging, silent);
      return before.success ? answer(asked.open({ world, timed, requests: timed.requests, before: before.value })) : before;
    },
    // It is played to its end, because what it holds of an event is decided in the declared movement.
    ends: () => Infinity,
    beside,
  });
  return {
    happened: () => ({
      success: true,
      value: { second, touches: asked.state.touches ?? [] },
    }),
    open: (timed) =>
      answer(asked.open({ world: null, timed, requests: timed.requests })),
    ends: asked.ends,
    beside,
  };
}
