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
): IAutoMovieStagingResult<ITimed> {
  const { passes, schedule, steps } = read;
  /** Whether a relation begins in a step, asked of its bodies and its begin once for all steps. */
  const beginsIn = (
    { frames, from }: IAutoMovieResolvedStatement,
  ): (at: number) => boolean => {
    const bodies: readonly number[] = frames.slice(0, 2).flatMap(bodiesOfFrame);
    const begin: number = schedule.seconds[from]!;
    return (at) => steps[at]!.stretches.some(
      (one) => bodies.includes(one.body) && schedule.seconds[one.from]! <= begin && begin <= schedule.seconds[one.to]!,
    );
  };
  const current: Set<number> = new Set();
  const turned: IAutoMovieStagingResult<ITimed> = settleTurns(
    read,
    movement.pieces,
    read.staging.statements.flatMap((resolved, number) => {
      if (resolved.statement.type !== "relation") return [];
      const isIn: (at: number) => boolean = beginsIn(resolved);
      if (!isIn(step)) return [];
      current.add(number);
      // The first step that comes to a relation takes its turn, and the later ones find it taken.
      for (let at: number = 0; at < step; ++at) if (isIn(at)) return [];
      return [number];
    }),
  );
  if (!turned.success) return turned;
  const timed: ITimed = turned.value;
  const { staging } = timed;
  const resting: ReadonlySet<number> = new Set(
    staging.statements.flatMap((resolved, number) =>
      current.has(number) && Object.values(holdOfStatement(resolved)).some((direction) => direction?.type === "rested")
        ? [number]
        : [],
    ),
  );
  if (resting.size === 0) return { success: true, value: timed };
  const places = passes.placeContacts(`${staging.staging.id}/${step}`, {
    staging,
    schedule,
    pieces: movement.pieces,
  });
  findingsOf(locateFindings(staging, staging.statements, places)).forEach(
    (finding) => passes.tell(finding),
  );
  const placed: Map<number, AutoMovieKinematicsContactPlacing.IPlace> = new Map();
  for (const place of places.value)
    if (resting.has(place.statement) && !placed.has(place.statement))
      placed.set(place.statement, place);
  return {
    success: true,
    value: {
      ...timed,
      staging: {
        ...staging,
        statements: staging.statements.map((resolved, number) => {
          const place: AutoMovieKinematicsContactPlacing.IPlace | undefined = placed.get(number);
          return place === undefined
            ? resolved
            : holdRest(resolved, place.values);
        }),
      },
    },
  };
}

function holdOfStatement(
  { statement }: IAutoMovieResolvedStatement,
): AutoMovieResolvedNumbers<IAutoMovieDirections> {
  return statement.type === "relation" ? (statement.hold ?? {}) : {};
}
