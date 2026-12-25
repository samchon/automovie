import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedState,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { layBase } from "../root-carrying/layBase";
import { startFromState } from "../staging-opening/startFromState";
import type { IMovement } from "./IMovement";
import type { IOpenedLeg } from "./IOpenedLeg";
import type { IReplaced } from "./IReplaced";
import type { ITimed } from "./ITimed";
import { beginReplaced } from "./beginReplaced";
import { passesAside } from "./passesAside";
import { playMovement } from "./playMovement";
import { resumeLaid } from "./resumeLaid";
import { startBodies } from "./startBodies";

/**
 * Let the bodies that a change begins set off in a step from the state that the change hands them.
 *
 * What ends there was finished by the steps before. Until now nobody knew where it would be, so what
 * is stated for the new bodies was laid from no place. It is laid again from their starts, and
 * so is that of every body that no step has worked on yet, because it may hang on theirs. The others
 * keep their curves.
 *
 * A body that goes on from an earlier leg does not begin here, although a step begins with it.
 *
 * @param leg What is finished when the steps are those of a later leg. Absent or `null`, nothing.
 * @returns The same objects when no change begins a body in this step.
 */
export function beginChanged(
  timed: ITimed,
  movement: IMovement,
  step: number,
  leg: Pick<IOpenedLeg, "bodies" | "finished"> | null = null,
): IAutoMovieStagingResult<IBegun> {
  const { statements, bodies } = timed.staging;
  const first: ReadonlySet<number> = new Set(
    timed.steps[step]!.stretches.flatMap(
      ({ body, from }) => (bodies[body]!.from === from ? [body] : []),
    ),
  );
  const changes: readonly number[] = statements.flatMap(
    ({ statement, bodies: named, from }, number) =>
      statement.type === "replace" && named.subarray(statement.ends.length).some((
        body,
      ) => first.has(body) && bodies[body]!.from === from)
        ? [number]
        : [],
  );
  const starts: Map<number, IAutoMovieResolvedBody.IStart> = new Map();
  for (const change of changes) {
    const replaced: IReplaced = beginReplaced(timed, movement.pieces, change);
    replaced.bodies.forEach((index, body): void => {
      // Of two changes that begin one body the first one counts.
      if (index !== -1 && !starts.has(body))
        starts.set(body, startOf(replaced, index));
    });
  }
  if (starts.size === 0)
    return { success: true, value: { timed, movement, starts } };

  const begun: ITimed = startBodies(timed, starts);
  // What is wrong with a base was told when it was laid for the first time.
  const aside: ITimed = {
    ...begun,
    passes: passesAside(timed.passes, `/begun/${step}`),
  };
  const base: ReturnType<typeof layBase> = layBase(aside);
  if (!base.success) return base;
  const laid: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> =
    leg === null
      ? { success: true, value: base.value.stated }
      : resumeLaid(aside, base.value.stated, leg);
  if (!laid.success) return laid;
  const finished: ReadonlySet<number> = new Set(
    timed.steps.slice(0, step).flatMap(({ stretches }) =>
      stretches.map(({ body }) => body),
    ),
  );
  const played: IAutoMovieStagingResult<IMovement> = playMovement(begun, {
    ...movement,
    stated: movement.stated.map((one) => (finished.has(one.body)
      ? one
      : (laid.value.find(({ body }) => body === one.body) ?? one))),
  });
  return played.success
    ? { success: true, value: { timed: begun, movement: played.value, starts } }
    : played;
}

/** What a step begins with. */
interface IBegun {
  /** The staging, in which each body that a change begins has a start in the world. */
  readonly timed: ITimed;

  /** The movement with what is stated for these bodies laid from there. */
  readonly movement: IMovement;

  /** The starts that were found, by the number of the body. */
  readonly starts: ReadonlyMap<number, IAutoMovieResolvedBody.IStart>;
}

/** Write the state of a body as a start in the world. */
function startOf(
  { state }: IReplaced,
  index: number,
): IAutoMovieResolvedBody.IStart {
  const body: IAutoMovieStagedState["bodies"][number] = state.bodies[index]!;
  return startFromState(body) ?? startFromState.rest(body.rig);
}
