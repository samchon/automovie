import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IHappened } from "./IHappened";
import type { ITimed } from "./ITimed";
import type { IWorld } from "./IWorld";
import type { IWorlds } from "./IWorlds";
import { passesAside } from "./passesAside";
import { playTouched } from "./playTouched";
import { worldName } from "./worldName";

/**
 * Play a staging as it would be if some of its statements did not exist, at the seconds that it has.
 *
 * What is silent in the movement that asks stays silent, so each movement that another one asks
 * for has more silent statements, and the asking ends without an order of the bodies. An equal
 * one is played once. It judges no event and moves no declared second, since it has to answer a
 * question about these seconds. Its bodies touch where they meet in it.
 *
 * @param declared The staging that asks, before any contact has got its place.
 * @param without Numbers of the statements that are left out beside those that are silent already.
 */
export function playWithout(
  declared: ITimed,
  without: Iterable<number>,
  worlds: IWorlds,
): IAutoMovieStagingResult<IWorld> {
  const silent: ReadonlySet<number> = new Set([...worlds.silent, ...without]);
  const name: string = worldName(declared.staging, silent);
  const known: IAutoMovieStagingResult<IWorld> | undefined = worlds.played.get(
    name,
  );
  if (known !== undefined) return known;
  const answer: IAutoMovieStagingResult<IWorld> = play();
  worlds.played.set(name, answer);
  return answer;

  function play(): IAutoMovieStagingResult<IWorld> {
    const happened: IAutoMovieStagingResult<IHappened> =
      worlds.begin?.beside(silent).happened(declared.staging) ??
        { success: true, value: { second: -Infinity, touches: [] } };
    if (!happened.success) return happened;
    return playTouched({
      declared,
      passes: passesAside(worlds.passes, `/without/${name}`),
      silent,
      happened: happened.value,
      play: (timed) => worlds.play(timed, { ...worlds, silent }),
    });
  }
}
