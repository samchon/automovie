import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IHeldModel } from "./IHeldModel";
import type { IMassProgram } from "./IMassProgram";
import type { IMassSolution } from "./IMassSolution";
import { solveMassWishes } from "./solveMassWishes";
import { spanHeldPieces } from "./spanHeldPieces";
import { tellMassBreach } from "./tellMassBreach";

/**
 * Move groups as if neither what bears them nor their end bounded them. It is taken where no
 * search within these bounds has ended. Where even that has no answer each mass stays above
 * the place at which it begins, whose numbers are all 0.
 *
 * @param tolerance Distance that counts as none, metres.
 */
export function settleHeldMasses(
  model: IHeldModel,
  statics: Omit<IMassProgram, "units">,
  tolerance: number,
): { readonly values: readonly number[]; readonly findings: readonly StagedFinding[] } {
  const { groups, size, units } = model;
  const free: IMassSolution = solveMassWishes({
    ...statics,
    units,
    rows: statics.rows.filter(({ states }) => states === undefined),
  });
  const values: readonly number[] = free.type === "solved"
    ? free.values
    : units.map(() => 0);
  const phases = groups.flatMap(({ level }) => level.phases);
  return {
    values,
    findings: (["end", "speed"] as const).flatMap((kind) => {
      const away: readonly number[] = statics.rows.filter(({ states }) => states === kind).map(
        ({ on, lower, upper }) => {
          const sum: number = on.reduce(
            (total, [unknown, factor]) => total + factor * values[unknown]!,
            0,
          );
          return Math.max(sum - upper, lower - sum);
        },
      );
      return tellMassBreach(
        { phases },
        spanHeldPieces(model),
        kind,
        { excess: Math.max(0, ...away), pieces: [] },
        size,
        tolerance,
      );
    }),
  };
}
