import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { placeRests } from "../contact-resting/placeRests";
import { plainStaging } from "../frame-moving/plainStaging";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IWorld } from "../leg-solving/IWorld";
import { passesAside } from "../leg-solving/passesAside";
import { playMovement } from "../leg-solving/playMovement";
import { prepareStepInputs } from "../leg-solving/prepareStepInputs";
import { restageTimed } from "../leg-solving/restageTimed";
import { sameInput } from "../span-recalling/sameInput";
import { silenceStatements } from "../staging-opening/silenceStatements";
import { layBase } from "./layBase";
import { prepareRoots } from "./prepareRoots";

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
  const wishes: readonly number[] = [...statements.keys()].filter((number) =>
    WISHES.has(statements[number]!.statement.type),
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
  // A ground starts at the beginning even on a resumed leg. Compare the actual
  // silent plan and tracks, not merely its original declarations or its end.
  const { replay } = declared;
  const before = replay && withoutServices(timed);
  const prior = replay?.before?.worlds?.get(part);
  if (replay && prior && sameInput(prior.before, before)) {
    (replay.now.worlds ??= new Map()).set(part, prior);
    return {
      success: true,
      value: {
        timed: { ...prior.after, passes: timed.passes },
        movement: prior.movement,
      },
    };
  }
  const base: ReturnType<typeof layBase> = layBase(timed);
  if (!base.success) return base;
  let played: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
    ...base.value,
    led: [],
    corrections: [],
    masses: [],
  });
  const { inputs, neighbours } = prepareStepInputs.forPlay(timed, "contacts");
  for (const step of timed.steps.keys()) {
    if (!played.success) return played;
    const rested: IAutoMovieStagingResult<ITimed> = placeRests(
      timed,
      played.value,
      step,
      inputs[step]!,
      neighbours,
    );
    if (!rested.success) return rested;
    if (rested.value === timed) continue;
    // What is held at such a place hangs on it.
    timed = prepareRoots(rested.value, timed.roots?.staging === timed.staging ? inputs[step]!.relations : undefined);
    played = playMovement(timed, played.value);
  }
  if (played.success && replay && before)
    (replay.now.worlds ??= new Map()).set(part, {
      before, after: withoutServices(timed), movement: played.value,
    });
  return played.success
    ? { success: true, value: { timed, movement: played.value } }
    : played;
}

/** A saved ground never retains the reader or an earlier edition. */
function withoutServices(
  { passes: _passes, replay: _replay, ...plan }: ITimed,
): Omit<ITimed, "passes" | "replay"> {
  return plan;
}

/** Kinds of statements that lay nothing by themselves. Only a solve answers them. */
const WISHES: ReadonlySet<string> = new Set(["goal", "influence", "condition"]);
