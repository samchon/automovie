import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ILegAsked } from "./ILegAsked";
import type { ILegPlayed } from "./ILegPlayed";
import type { IPassState } from "./IPassState";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import type { IWay } from "./IWay";
import type { IWorlds } from "./IWorlds";
import { beginLeg } from "./beginLeg";
import { layWays } from "./layWays";
import { playSteps } from "./playSteps";
import { setTimes } from "./setTimes";

/**
 * Play a staging from the begin of a leg to its end, as if nothing undecided came.
 *
 * Each body that begins in the leg goes on from the place and the speed to which the finished movement
 * has led it. The movement is worked out again only where a distance or a limit of a rig asks for
 * other times, a counted number of times. What a round that was done again has told is gone with it.
 */
export function playLeg(asked: ILegAsked): IAutoMovieStagingResult<ILegPlayed> {
  const { staging, reads, leg } = asked;
  let told: ILegPlayed.IRemark[] = [];
  const tell: IPasses["tell"] = (finding, second) => {
    told.push({ finding, second: second ?? null });
  };
  const passes: IPasses = { ...asked.passes, tell };
  const ways: IAutoMovieStagingResult<readonly IWay[]> = layWays({ passes, staging, reads });
  if (!ways.success) return ways;
  const laid: readonly ILegPlayed.IRemark[] = told;

  /** Set the times. What the steps tell afterwards is kept with its second, beside what the plan has told. */
  const solve = (state: IPassState): IAutoMovieStagingResult<ITimed> => {
    const timed: IAutoMovieStagingResult<ITimed> = setTimes({ passes, staging, reads, ways: ways.value, state, leg });
    return timed.success ? { success: true, value: { ...timed.value, passes: { ...timed.value.passes, tell } } } : timed;
  };

  let state: IPassState = asked.state;
  const first: IAutoMovieStagingResult<ITimed> = solve(state);
  if (!first.success) return first;
  let timed: ITimed = first.value;
  for (;;) {
    told = [];
    // Other seconds need other movements beside this one.
    const worlds: IWorlds["played"] = new Map();
    const one: ReturnType<typeof playSteps> = playSteps(timed, state, solve, {
      passes: timed.passes, silent: new Set(), played: worlds, begin: beginLeg(asked),
    });
    if (!one.success) return one;
    if (one.value.type !== "played") {
      ({ timed, state } = one.value);
      continue;
    }
    const played = one.value;
    return {
      success: true,
      value: {
        timed: played.timed,
        state,
        played,
        loose: played.loose,
        done: played.done,
        worlds: new Map([...worlds].flatMap(([name, world]) => (world.success ? [[name, world.value]] : []))),
        told: [...laid, ...told, ...played.timed.told.map((finding) => ({ finding, second: null }))],
      },
    };
  }
}
