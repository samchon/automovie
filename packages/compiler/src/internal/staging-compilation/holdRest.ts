import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { DIRECTIONS } from "./DIRECTIONS";

/**
 * Hold each direction of a relation that rests at the number at which it rests.
 *
 * @param values One number for each of `DIRECTIONS`.
 */
export function holdRest(
  resolved: IAutoMovieResolvedStatement,
  values: Float64Array,
): IAutoMovieResolvedStatement {
  const { statement } = resolved;
  if (statement.type !== "relation") return resolved;
  const hold: AutoMovieResolvedNumbers<IAutoMovieDirections> = Object.fromEntries(
    Object.entries(statement.hold ?? {}).map(([name, direction]) => {
      const index: number = DIRECTIONS.indexOf(
        name as keyof IAutoMovieDirections,
      );
      return [
        name,
        direction?.type === "rested"
          ? { type: "held", value: values[index]! }
          : direction,
      ];
    }),
  );
  return { ...resolved, statement: { ...statement, hold } };
}
