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
import { silenceStatements } from "./silenceStatements";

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
 * @param silent Numbers of the statements that are left out beside the wishes.
 * @param track Writes the frames that this movement reads itself from others. Absent, it has none.
 */
export function groundMovement(
  declared: ITimed,
  silent: ReadonlySet<number> = new Set(),
  track: (timed: ITimed) => ITimed["tracks"] = () => [],
): IAutoMovieStagingResult<IWorld> {
  const { statements } = declared.staging;
  const wishes: readonly number[] = [...statements.keys()].filter(
    (number) => WISHES.has(statements[number]!.statement.type),
  );
  // A frame that asks for this very movement is an ordinary one in it.
  const plain: IAutoMovieResolvedStaging = plainStaging(
    silenceStatements(declared.staging, new Set([...silent, ...wishes])),
    (frame) => frame.statements.every((number) => silent.has(number)),
  );
  // The steps of a later leg do not reach the contacts before it, so they are ordered for this movement.
  const staging: IAutoMovieResolvedStaging = declared.begin === 0
    ? plain
    : { ...plain };
  const part: string = `/ground${[...silent].map((number) => `/${number}`).join("")}`;
  const restaged: IAutoMovieStagingResult<ITimed> = restageTimed(
    { ...declared, begin: 0, passes: passesAside(declared.passes, part) },
    staging,
  );
  if (!restaged.success) return restaged;
  let timed: ITimed = { ...restaged.value, tracks: track(restaged.value) };
  const base: ReturnType<typeof layBase> = layBase(timed);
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
    ? { success: true, value: { timed, movement: played.value } }
    : played;
}

/** Kinds of statements that lay nothing by themselves. Only a solve answers them. */
const WISHES: ReadonlySet<string> = new Set([
  "goal",
  "influence",
  "condition",
]);
