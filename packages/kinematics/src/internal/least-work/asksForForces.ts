import type { IAutoMovieResolvedStatement } from "@automovie/interface";

/** What carries one measure or several of them. */
interface IAsking {
  readonly type?: string;
  readonly of?: unknown;
  readonly measure?: IAsking;
}

/** Measures whose value follows from the masses, their movement and all that bears them. */
const FORCES: ReadonlySet<string> = new Set([
  "effort",
  "load",
  "power",
  "support",
]);

/**
 * Tell whether a statement compares a force or what follows from one.
 *
 * Such a value rests on the whole mass of its bodies with all that they carry, whatever
 * frame or joint the statement names.
 */
export function asksForForces(
  { statement }: IAutoMovieResolvedStatement,
): boolean {
  switch (statement.type) {
    case "condition":
      return asks(statement.that);
    case "goal":
      return asks(statement.aim);
    case "addition":
      return statement.follows !== undefined && asks(statement.follows);
    case "lock":
      return statement.while !== undefined && asks(statement.while);
    case "instant":
      return statement.at?.type === "event" && asks(statement.at.that);
    case "base":
    case "coupling":
    case "cut":
    case "influence":
    case "keys":
    case "manner":
    case "meeting":
    case "path":
    case "relation":
    case "release":
    case "replace":
    case "set":
    case "shape":
      return false;
  }
}

function asks({ type, of, measure }: IAsking): boolean {
  if (type !== undefined && FORCES.has(type)) return true;
  if (measure !== undefined) return asks(measure);
  if (of === undefined || of === null || typeof of !== "object") return false;
  return (Array.isArray(of) ? (of as readonly IAsking[]) : [of as IAsking]).some(
    asks,
  );
}
