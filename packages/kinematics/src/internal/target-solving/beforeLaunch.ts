import type { IAutoMovieResolvedPieces, IAutoMovieResolvedPose } from "@automovie/interface";

import { flightsOf } from "../flight-timing/flightsOf";
import { activeAt } from "../frame-moving/activeAt";
import { rigidFrame } from "../frame-moving/rigidFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { rootSections } from "../root-carrying/rootSections";
import { strikesOf } from "../strike-resolving/strikesOf";
import { arrivesAt } from "./arrivesAt";
import { restateAim } from "./restateAim";

/**
 * Leave a struck root's departure to the impact. Applying its velocity goal
 * to the approach as well would subtract the requested speed from the impulse.
 * A miss, or a root which cannot fly, keeps the ordinary arrival goal.
 */
export function beforeLaunch(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  statements: readonly number[],
  second: number,
  pose: IAutoMovieResolvedPose,
  blows?: readonly (readonly [number, number])[],
): ITimed {
  const { staging, schedule: { seconds } } = timed;
  let approaching = timed;
  let launched: Set<number> | undefined;
  for (const number of statements) {
    const { statement, frames, from, to } = staging.statements[number]!;
    if (statement.type !== "goal" || statement.aim.type !== "frame" ||
        !statement.aim.velocity || seconds[from] !== second || seconds[to] !== second)
      continue;
    const root = rigidFrame(frames[1]!);
    if (!root || root.body < 0 || root.link !== 0 || staging.bodies[root.body]!.fixed) continue;
    if (!launched) {
      launched = new Set();
      for (const index of activeAt(staging, seconds, second)) {
        if (staging.statements[index]!.statement.type !== "goal") continue;
        for (const strike of strikesOf(timed, index)) {
          const { a, b, answers } = strike;
          if (!answers[1] || strike.second !== second || launched.has(b.body)) continue;
          if (blows
            ? blows.some(([one, other]) => one === a.body && other === b.body)
            : arrivesAt(timed, pieces, strike, undefined, pose) !== null)
            launched.add(b.body);
        }
      }
      if (!launched.size) return timed;
      const flights = flightsOf(timed, rootSections(timed, true));
      for (const body of launched)
        if (!flights.some((one) => one.body === body && one.interval.start <= second && second < one.interval.end))
          launched.delete(body);
    }
    if (launched.has(root.body))
      approaching = restateAim(approaching, number, ({ aim, in: frame }) => {
        const { velocity: _velocity, ...position } = aim;
        return { aim: position, in: frame };
      });
  }
  return approaching;
}
