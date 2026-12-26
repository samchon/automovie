import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/**
 * Hold each direction of a relation that rests at the number at which it rests.
 *
 * Surfaces that meet do not slip from where they come to rest. So their level directions are held at a
 * slip of 0, and the place itself stands beside the statement.
 *
 * @param values One number for each of `DIRECTION_NAMES`.
 */
export function holdRest(
  resolved: IAutoMovieResolvedStatement,
  values: Float64Array,
): IAutoMovieResolvedStatement {
  const { statement } = resolved;
  if (statement.type !== "relation") return resolved;
  const faces: boolean = statement.meet === "surfaces";
  const hold: AutoMovieResolvedNumbers<IAutoMovieDirections> = Object.fromEntries(
    Object.entries(statement.hold ?? {}).map(([name, direction]) => {
      const index: number = Reading.DIRECTION_NAMES.indexOf(
        name as keyof IAutoMovieDirections,
      );
      return [
        name,
        direction?.type === "rested"
          ? { type: "held", value: faces && (name === "x" || name === "z") ? 0 : values[index]! }
          : direction,
      ];
    }),
  );
  const held: IAutoMovieResolvedStatement = { ...resolved, statement: { ...statement, hold } };
  if (!faces) return held;
  const [x, z] = (["x", "z"] as const).map((name): number | null =>
    (statement.hold?.[name]?.type === "rested" ? values[Reading.DIRECTION_NAMES.indexOf(name)]! : null));
  return x === null && z === null ? held : { ...held, rests: [x!, z!] };
}
