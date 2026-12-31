import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { listAtoms } from "../staging-reading/listAtoms";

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
      const index: number = AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.indexOf(
        name as keyof IAutoMovieDirections,
      );
      return [
        name,
        direction?.type === "rested"
          ? {
              type: "held",
              value: faces && (name === "x" || name === "z")
                ? 0
                : values[index]!,
            }
          : direction,
      ];
    }),
  );
  // A numeric hold no longer owns the slot for its explicit reference time.
  // Keep later directions, loads and lead keys at their original moments.
  const hasTime = Object.values(statement.hold ?? {}).some(
    (direction) => direction?.type === "rested" && direction.at !== undefined,
  );
  const moments = hasTime
    ? Int32Array.from(listAtoms(resolved).flatMap((atom) =>
        atom.type === "moment" && !(atom.path[0] === "hold" && atom.owner.type === "rested")
          ? [atom.moment] : []))
    : resolved.moments;
  const held: IAutoMovieResolvedStatement = {
    ...resolved,
    moments,
    statement: { ...statement, hold },
  };
  if (!faces) return held;
  const [x, z] = (["x", "z"] as const).map((name): number | null =>
    (statement.hold?.[name]?.type === "rested" ? values[AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.indexOf(name)]! : null));
  return x === null && z === null ? held : { ...held, rests: [x!, z!] };
}
