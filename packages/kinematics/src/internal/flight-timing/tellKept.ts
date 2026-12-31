import { placeFinding } from "../finding-placing/placeFinding";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { IFlightInput } from "./IFlightInput";
import type { IKeptFinding } from "./IKeptFinding";

/**
 * Tell what was found with a flight, whether it was flown just now or kept.
 *
 * A doubt goes to its statement as the staging names it now. The declaration can place it elsewhere than when the
 * flight was found, also where no number has changed.
 *
 * @param input What is asked of the flight now.
 * @param segments The place of everything that Physics has told.
 */
export function tellKept(
  staging: ITimed["staging"],
  { statements }: Pick<IFlightInput<unknown>, "statements">,
  findings: readonly IKeptFinding[],
  segments: IPasses.IFinding["segments"],
  tell: (finding: IPasses.IFinding) => void,
): void {
  for (const { statement, finding } of findings)
    tell(statement === null ? { ...finding, segments } : placeFinding(staging, statements[statement]!, finding));
}
