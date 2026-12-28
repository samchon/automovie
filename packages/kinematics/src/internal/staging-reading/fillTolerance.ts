import type {
  AutoMovieResolvedNumbers,
  AutoMovieStagingUnit,
  IAutoMovieStagingMeasure,
  IAutoMovieStagingPredicate,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { PlainStatement } from "./PlainStatement";
import { measureUnit } from "./measureUnit";

/** State every tolerance that a statement leaves to the staging. */
export function fillTolerance(
  reading: IReading,
  statement: PlainStatement,
): PlainStatement {
  const { tolerance } = reading.staging;
  switch (statement.type) {
    case "relation":
    case "path":
    case "keys":
      return {
        ...statement,
        tolerance: { ...tolerance, ...statement.tolerance },
      };
    case "goal": {
      const { aim } = statement;
      return {
        ...statement,
        aim: aim.type === "frame"
          ? { ...aim, tolerance: { ...tolerance, ...aim.tolerance } }
          : fill(aim),
      };
    }
    case "instant":
      return statement.at?.type === "event"
        ? {
            ...statement,
            at: { ...statement.at, that: fillAll(statement.at.that) },
          }
        : statement;
    case "condition":
      return { ...statement, that: fillAll(statement.that) };
    case "lock":
      return statement.while === undefined
        ? statement
        : { ...statement, while: fillAll(statement.while) };
    case "addition":
    case "base":
    case "coupling":
    case "cut":
    case "influence":
    case "manner":
    case "meeting":
    case "release":
    case "replace":
    case "set":
    case "shape":
      return statement;
  }

  function fill<One extends IMeasured>(one: One): One {
    if (one.tolerance !== undefined) return one;
    const unit: AutoMovieStagingUnit | null = measureUnit(
      reading,
      one.measure as IAutoMovieStagingMeasure,
    );
    return {
      ...one,
      tolerance: unit === "m" ? tolerance.distance : tolerance.angle,
    };
  }

  function fillAll(
    predicate: AutoMovieResolvedNumbers<IAutoMovieStagingPredicate>,
  ): AutoMovieResolvedNumbers<IAutoMovieStagingPredicate> {
    if (predicate.type === "within") return fill(predicate);
    if (predicate.type === "all" || predicate.type === "any")
      return { ...predicate, of: predicate.of.map(fillAll) };
    return predicate.type === "not"
      ? { ...predicate, of: fillAll(predicate.of) }
      : predicate;
  }
}

/** Something measured with the error that still counts. */
interface IMeasured {
  readonly measure: AutoMovieResolvedNumbers<IAutoMovieStagingMeasure>;
  readonly tolerance?: number;
}
