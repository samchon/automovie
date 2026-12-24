import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { ILevelGroup } from "./ILevelGroup";
import type { IMassBreach } from "./IMassBreach";
import type { IMassProgram } from "./IMassProgram";
import type { IMassRow } from "./IMassRow";
import type { IMassSize } from "./IMassSize";
import type { IMassSolution } from "./IMassSolution";
import type { IMassSpan } from "./IMassSpan";
import { measureMassBreach } from "./measureMassBreach";
import { solveMassWishes } from "./solveMassWishes";
import { tellMass } from "./tellMass";
import { tellMassBreach } from "./tellMassBreach";
import { widenMassRows } from "./widenMassRows";

/**
 * Find the nearest height of a mass that has none within its bounds.
 *
 * What bounds it is widened in turn by the least that lets the rest hold. The first kind that
 * is enough counts. Where none is, all are left out.
 *
 * @param tolerance Distance that counts as none, metres.
 * @returns The unknowns, or `null` where even that has no answer.
 */
export function loosenMassHeight(
  group: ILevelGroup,
  spans: readonly IMassSpan[],
  program: IMassProgram,
  size: IMassSize,
  tolerance: number,
): { readonly values: readonly number[] | null; readonly findings: readonly StagedFinding[] } {
  for (const kind of ["height", "load", "end"] as const) {
    const breach: IMassBreach | undefined = measureMassBreach(
      program,
      kind,
      kind === "end" ? "speed" : undefined,
    );
    if (!breach) continue;
    let rows: readonly IMassRow[] = widenMassRows(
      program.rows,
      kind,
      breach.excess,
    );
    const findings: StagedFinding[] = [
      ...tellMassBreach(group, spans, kind, breach, size, tolerance),
    ];
    const faster: IMassBreach | undefined = kind === "end"
      ? measureMassBreach({ ...program, rows }, "speed")
      : undefined;
    if (faster) {
      rows = widenMassRows(rows, "speed", faster.excess);
      findings.push(
        ...tellMassBreach(group, spans, "speed", faster, size, tolerance),
      );
    }
    const solution: IMassSolution = solveMassWishes({ ...program, rows });
    if (solution.type === "solved")
      return { values: solution.values, findings };
  }
  const free: IMassSolution = solveMassWishes({
    ...program,
    rows: program.rows.filter(({ states }) => states === undefined),
  });
  const solved: boolean = free.type === "solved";
  return {
    values: solved ? free.values : null,
    findings: [tellMass(
      "undecided", null, "A height of the mass within its bounds, or what is missing for one",
      `The search ended without one and without a proof that there is none. ${solved ? "The mass moves as if neither its contacts, its chains nor its end bounded its height." : "The mass keeps the height at which it begins."}`,
      "Change the times or the contacts of the phases.",
    )],
  };
}
