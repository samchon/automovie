import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsContactPlacing } from "@automovie/kinematics";

import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { DIRECTIONS } from "./DIRECTIONS";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { locateFindings } from "./locateFindings";

/**
 * Give each direction that rests the number at which it rests, for the relations of a step.
 *
 * It is chosen once, before any pose, from where the way of the body leads what touches. From
 * then on it is a held number like any other, so a contact stands still from its begin to its
 * end. One that an earlier step has settled is held already and is not chosen again.
 *
 * @param movement The movement as far as it is known, with the first ways of this step.
 */
export function placeRests(timed: ITimed, movement: IMovement, step: number): IAutoMovieStagingResult<ITimed> {
  const { passes, staging, schedule, steps } = timed;
  const isNow = ({ frames, from }: IAutoMovieResolvedStatement): boolean => {
    const bodies: readonly number[] = frames.slice(0, 2).flatMap(bodiesOfFrame);
    const begin: number = schedule.seconds[from]!;
    return steps[step]!.stretches.some(
      (one) => bodies.includes(one.body) && schedule.seconds[one.from]! <= begin && begin <= schedule.seconds[one.to]!,
    );
  };
  const resting: ReadonlySet<number> = new Set(
    staging.statements.flatMap((resolved, number) =>
      Object.values(holdOfStatement(resolved)).some((direction) => direction?.type === "rested") && isNow(resolved) ? [number] : [],
    ),
  );
  if (resting.size === 0) return { success: true, value: timed };
  const places: IAutoMovieStagingResult<readonly AutoMovieKinematicsContactPlacing.IPlace[]> = passes.placeContacts(
    `${staging.staging.id}/${step}`,
    { staging, schedule, pieces: movement.pieces },
  );
  if (!places.success) return locateFindings(staging, staging.statements, places);
  return {
    success: true,
    value: {
      ...timed,
      staging: {
        ...staging,
        statements: staging.statements.map((resolved, number) => {
          const place: AutoMovieKinematicsContactPlacing.IPlace | undefined = places.value.find((one) => one.statement === number);
          return place === undefined || !resting.has(number) ? resolved : settle(resolved, place.values);
        }),
      },
    },
  };
}

function holdOfStatement({ statement }: IAutoMovieResolvedStatement): AutoMovieResolvedNumbers<IAutoMovieDirections> {
  return statement.type === "relation" ? (statement.hold ?? {}) : {};
}

/** Hold each direction that rested at its number. */
function settle(resolved: IAutoMovieResolvedStatement, values: Float64Array): IAutoMovieResolvedStatement {
  const { statement } = resolved;
  if (statement.type !== "relation") return resolved;
  const hold: AutoMovieResolvedNumbers<IAutoMovieDirections> = Object.fromEntries(
    Object.entries(holdOfStatement(resolved)).map(([name, direction]) => {
      const index: number = DIRECTIONS.indexOf(name as keyof IAutoMovieDirections);
      return [name, direction?.type === "rested" ? { type: "held", value: values[index]! } : direction];
    }),
  );
  return { ...resolved, statement: { ...statement, hold } };
}
