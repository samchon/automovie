import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import { locateStatement } from "./locateStatement";

/**
 * Lead a finding about one statement to where the author wrote it.
 *
 * Its own steps begin at the statement. One that already names a statement or a body of the
 * staging stays as it is.
 *
 * @param statement Number of the statement.
 */
export function placeFinding(
  { staging, statements }: IAutoMovieResolvedStaging,
  statement: number,
  finding: IPasses.IFinding,
): IPasses.IFinding {
  const [first] = finding.segments;
  if (first === "statements" || first === "bodies") return finding;
  return {
    ...finding,
    segments: [
      ...locateStatement(staging.statements, statements[statement]!.address),
      ...finding.segments,
    ],
  };
}
