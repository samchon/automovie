import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import { findingsOf } from "../finding-placing/findingsOf";
import { locateFindings } from "../finding-placing/locateFindings";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { settleTurns } from "../leg-solving/settleTurns";
import { holdRest } from "./holdRest";

/**
 * Give each direction that rests the number at which it rests, for the relations of a step, and each
 * site that fits at several turns the one that it takes.
 *
 * It is chosen once, before any pose, from where the way of the body leads what touches. From
 * then on it is a held number like any other, so a contact stands still from its begin to its
 * end. One that an earlier step has settled is held already and is not chosen again. The turn of a
 * site is taken before, because a place on it is counted along its axes.
 *
 * @param movement The movement as far as it is known, with the first ways of this step.
 */
export function placeRests(
  read: ITimed,
  movement: IMovement,
  step: number,
  inputs: { readonly relations: readonly number[]; readonly turns: readonly number[] } = contactsAt(read, step),
  neighbours?: (requested: ReadonlySet<number>) => readonly number[],
): IAutoMovieStagingResult<ITimed> {
  const { passes, schedule } = read;
  const turned: IAutoMovieStagingResult<ITimed> = settleTurns(
    read,
    movement.pieces,
    inputs.turns,
  );
  if (!turned.success) return turned;
  const timed: ITimed = turned.value;
  const { staging } = timed;
  const resting: ReadonlySet<number> = new Set(
    inputs.relations.filter((number) =>
      Object.values(holdOfStatement(staging.statements[number]!)).some((direction) => direction?.type === "rested"),
    ),
  );
  if (resting.size === 0) return { success: true, value: timed };
  const places = passes.placeContacts(`${staging.staging.id}/${step}`, {
    staging,
    schedule,
    pieces: movement.pieces,
    ...(neighbours ? { relations: neighbours(resting) } : {}),
  });
  findingsOf(locateFindings(staging, staging.statements, places)).forEach(
    (finding) => passes.tell(finding),
  );
  const placed: Map<number, AutoMovieKinematicsContactPlacing.IPlace> = new Map();
  for (const place of places.value)
    if (resting.has(place.statement) && !placed.has(place.statement))
      placed.set(place.statement, place);
  if (!placed.size) return { success: true, value: timed };
  const statements = staging.statements.slice();
  for (const [number, place] of placed)
    statements[number] = holdRest(statements[number]!, place.values);
  return { success: true, value: { ...timed, staging: { ...staging, statements } } };
}

/** A single step needs no index of future steps. */
function contactsAt({ staging, schedule: { seconds }, steps }: ITimed, step: number) {
  const relations: number[] = [];
  const turns: number[] = [];
  for (const [number, one] of staging.statements.entries()) {
    if (one.statement.type !== "relation") continue;
    const bodies = one.frames.slice(0, 2).flatMap(bodiesOfFrame);
    const start = seconds[one.from]!;
    const active = (at: number) => steps[at]!.stretches.some(({ body, from, to }) =>
      bodies.includes(body) && seconds[from]! <= start && start <= seconds[to]!);
    if (!active(step)) continue;
    relations.push(number);
    let first = 0;
    while (first < step && !active(first)) ++first;
    if (first === step) turns.push(number);
  }
  return { relations, turns };
}

function holdOfStatement(
  { statement }: IAutoMovieResolvedStatement,
): AutoMovieResolvedNumbers<IAutoMovieDirections> {
  return statement.type === "relation" ? (statement.hold ?? {}) : {};
}
