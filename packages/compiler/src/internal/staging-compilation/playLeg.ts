import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ILegAsked } from "./ILegAsked";
import type { ILegPlayed } from "./ILegPlayed";
import type { IOpenedLeg } from "./IOpenedLeg";
import type { IPassState } from "./IPassState";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import type { IWay } from "./IWay";
import { layWays } from "./layWays";
import { playSteps } from "./playSteps";
import { setTimes } from "./setTimes";
import { stagingFinding } from "./stagingFinding";

/**
 * Play a staging from the begin of a leg to its end, as if nothing undecided came.
 *
 * The movement is worked out again only where a distance or a limit of a rig asks for other
 * times, a counted number of times. What a round that was done again has told is gone with it.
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
    const one: ReturnType<typeof playSteps> = playSteps(timed, state, solve);
    if (!one.success) return one;
    if (one.value.type !== "played") {
      ({ timed, state } = one.value);
      continue;
    }
    const played = one.value;
    const opened: IOpenedLeg | null = asked.open({ world: null, timed: { ...played.timed, tracks: played.tracks }, requests: [] });
    // @todo Set each body off from its state at this second, in place of telling that it may jump.
    if (leg.by !== null && opened !== null && opened.bodies.size > 0) {
      const ids: string = [...opened.bodies].map((body) => played.timed.staging.bodies[body]!.id).join(", ");
      tell(stagingFinding({
        kind: "uncalculated",
        segments: [],
        value: leg.second,
        expected: "A movement that goes on from the place and the speed that it has when something is decided",
        reason: `From ${leg.second} s on the movement of ${ids} is laid as if the decision had been known from the begin of the staging. So its place and its speed can jump at that second.`,
        fix: "Look at that second. Nothing in the statement is wrong.",
      }), leg.second);
    }
    return {
      success: true,
      value: {
        timed: played.timed,
        state,
        played,
        loose: [],
        done: new Set(played.timed.steps.keys()),
        worlds: new Map(),
        told: [...laid, ...told, ...played.timed.told.map((finding) => ({ finding, second: null }))],
      },
    };
  }
}
