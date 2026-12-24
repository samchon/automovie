import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import type { IWorld } from "./IWorld";
import { layBase } from "./layBase";
import { passesAside } from "./passesAside";
import { placeRests } from "./placeRests";
import { plainStaging } from "./plainStaging";
import { playMovement } from "./playMovement";
import { restageTimed } from "./restageTimed";

/**
 * Lay the movement that the bases, the ways and the additions give by themselves.
 *
 * No wish, no mass and no correction is in it. A body without a base stands where it begins, at
 * its rest values, and goes with what holds it. A contact whose place is chosen by the engine is
 * chosen here for this movement alone. So it hangs on the seconds and on nothing that a solve
 * finds, and whoever aims at a place in it waits for nobody. It is laid from the begin of the staging
 * on, also when a later leg asks for it, so every contact finds the place that it had before.
 *
 * @param declared The staging at its seconds, before any contact has got its place.
 */
export function groundMovement(
  declared: ITimed,
): IAutoMovieStagingResult<IWorld> {
  // A frame that asks for this very movement is an ordinary one in it.
  const plain: IAutoMovieResolvedStaging = plainStaging(
    declared.staging,
    ({ rule }) => rule.without === undefined,
  );
  // The steps of a later leg do not reach the contacts before it, so they are ordered for this movement.
  const staging: IAutoMovieResolvedStaging = declared.begin === 0
    ? plain
    : { ...plain };
  const restaged: IAutoMovieStagingResult<ITimed> = restageTimed(
    { ...declared, begin: 0, passes: passesAside(declared.passes, PART) },
    staging,
  );
  if (!restaged.success) return restaged;
  let timed: ITimed = restaged.value;
  // Without such a frame the played movement begins with the same bases, and they are laid once.
  const base: ReturnType<typeof layBase> = layBase(
    plain === declared.staging
      ? { ...timed, passes: passesAside(declared.passes, "") }
      : timed,
  );
  if (!base.success) return base;
  let played: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
    ...base.value,
    led: [],
    corrections: [],
    masses: [],
  });
  for (const step of timed.steps.keys()) {
    if (!played.success) return played;
    const rested: IAutoMovieStagingResult<ITimed> = placeRests(
      timed,
      played.value,
      step,
    );
    if (!rested.success) return rested;
    if (rested.value === timed) continue;
    // What is held at such a place hangs on it.
    timed = rested.value;
    played = playMovement(timed, played.value);
  }
  return played.success
    ? {
        success: true,
        value: {
          timed,
          movement: played.value,
          loose: [],
          requests: [],
          touches: [],
          isOpen: false,
        },
      }
    : played;
}

/** What the names of its own answers end with. */
const PART: string = "/ground";
