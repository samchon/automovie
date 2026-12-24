import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ILegAsked } from "./ILegAsked";
import type { IOpenedLeg } from "./IOpenedLeg";
import type { IStepsBegin } from "./IStepsBegin";
import type { ITimed } from "./ITimed";
import type { IWorld } from "./IWorld";
import { addressKey } from "./addressKey";
import { playEarlier } from "./playEarlier";
import { unopened } from "./unopened";
import { worldName } from "./worldName";

/** Tell from where the steps of a leg go on, for the declared movement and for each one beside it. */
export function beginLeg(asked: ILegAsked): IStepsBegin {
  const answer = (opened: IOpenedLeg | null): IAutoMovieStagingResult<IOpenedLeg> =>
    opened === null ? unopened(asked.leg.second) : { success: true, value: opened };
  const beside = (silent: ReadonlySet<number>): IStepsBegin => ({
    open: (timed: ITimed) => {
      const world: string = worldName(timed.staging, silent);
      const known: IOpenedLeg | null = asked.open({ world, timed, requests: timed.requests });
      if (known !== null || asked.earlier.length === 0) return answer(known);
      // Nobody has asked for this movement before, so it is played up to here first.
      const names: ReadonlySet<string> = new Set(Array.from(silent, (number) => addressKey(timed.staging.statements[number]!.address)));
      const before: IAutoMovieStagingResult<IWorld> = playEarlier(asked, names);
      return before.success ? answer(asked.open({ world, timed, requests: timed.requests, before: before.value })) : before;
    },
    // It is played to its end, because what it holds of an event is decided in the declared movement.
    ends: () => Infinity,
    beside,
  });
  return { open: (timed) => answer(asked.open({ world: null, timed, requests: timed.requests })), ends: asked.ends, beside };
}
