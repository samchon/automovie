import type { IAutoMovieResolvedStaging, IAutoMovieStagingResult } from "@automovie/interface";

import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import type { IWorld } from "./IWorld";
import { layBase } from "./layBase";
import { passesAside } from "./passesAside";
import { placeRests } from "./placeRests";
import { plainStaging } from "./plainStaging";
import { playMovement } from "./playMovement";
import { restageTimed } from "./restageTimed";

/** What the names of its own answers end with. */
const PART: string = "/ground";

/**
 * Lay the movement that the bases, the ways and the additions give by themselves.
 *
 * No wish, no mass and no correction is in it. A body without a base stands where it begins, at
 * its rest values, and goes with what holds it. A contact whose place is chosen by the engine is
 * chosen here for this movement alone. So it hangs on the seconds and on nothing that a solve
 * finds, and whoever aims at a place in it waits for nobody.
 *
 * @param declared The staging at its seconds, before any contact has got its place.
 */
export function groundMovement(declared: ITimed): IAutoMovieStagingResult<IWorld> {
  // A frame that asks for this very movement is an ordinary one in it.
  const staging: IAutoMovieResolvedStaging = plainStaging(declared.staging, ({ rule }) => rule.without === undefined);
  const restaged: IAutoMovieStagingResult<ITimed> = restageTimed({ ...declared, passes: passesAside(declared.passes, PART) }, staging);
  if (!restaged.success) return restaged;
  let timed: ITimed = restaged.value;
  // Without such a frame the played movement begins with the same bases, and they are laid once.
  const base: ReturnType<typeof layBase> = layBase(
    staging === declared.staging ? { ...timed, passes: passesAside(declared.passes, "") } : timed,
  );
  if (!base.success) return base;
  let played: IAutoMovieStagingResult<IMovement> = playMovement(timed, { ...base.value, led: [], corrections: [], masses: [] });
  for (const step of timed.steps.keys()) {
    if (!played.success) return played;
    const rested: IAutoMovieStagingResult<ITimed> = placeRests(timed, played.value, step);
    if (!rested.success) return rested;
    if (rested.value === timed) continue;
    // What is held at such a place hangs on it.
    timed = rested.value;
    played = playMovement(timed, played.value);
  }
  return played.success ? { success: true, value: { timed, movement: played.value } } : played;
}
