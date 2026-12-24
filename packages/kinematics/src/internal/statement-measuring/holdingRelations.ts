import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingScalar,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { boundKeys } from "../motion-measuring/boundKeys";
import { holdsAt } from "../motion-measuring/holdsAt";
import { listAtoms } from "../staging-reading/listAtoms";
import { askRange } from "./askRange";

/**
 * The relations that hold at one second, each with the share of the place of `b` that `a`
 * gives.
 *
 * Where a relation states no share, a body that is fixed or the world gives all of it. Else
 * each side gives the half, so either one is carried with the other.
 */
export function holdingRelations(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  second: number,
  side: AutoMovieCompilerSide,
): readonly AutoMovieKinematicsFrameReading.IRelation[] {
  const stands = (frame: IAutoMovieResolvedFrame): boolean =>
    frame.type === "derived"
      ? frame.of.length > 0 && frame.of.every(stands)
      : frame.body < 0 || staging.bodies[frame.body]!.fixed;
  return staging.statements.flatMap(
    (resolved): readonly AutoMovieKinematicsFrameReading.IRelation[] => {
      const { statement, frames, from, to } = resolved;
      if (
        statement.type !== "relation" || !holdsAt({ start: seconds[from]!, end: seconds[to]! }, second, side)
      )
        return [];
      const [a, b] = [frames[0]!, frames[1]!];
      const { lead }: { readonly lead?: AutoMovieResolvedNumbers<IAutoMovieStagingScalar> } = statement;
      if (lead === undefined)
        return [{ a, b, lead: stands(a) ? 1 : stands(b) ? 0 : 0.5 }];
      if (typeof lead === "number") return [{ a, b, lead }];
      const moments: readonly number[] = listAtoms(resolved).flatMap(
        (atom) => (atom.type === "moment" && atom.path[0] === "lead"
          ? [atom.moment]
          : []),
      );
      const bound = boundKeys(
        lead.keys.map(({ value, rate }, key: number) => ({
          second: seconds[moments[key]!]!,
          value,
          rate: rate ?? null,
        })),
      );
      return [
        {
          a,
          b,
          lead: askRange({ least: bound, most: null }, second, side).least,
        },
      ];
    },
  );
}
