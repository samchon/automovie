import type { IUnitRow } from "./IUnitRow";

/** Write one verdict as a log line, with the reason of a failure below it. */
export function describeCase(
  { file, test, state, ms, reason }: IUnitRow,
): string {
  const name: string = test === undefined ? file : `${file} > ${test}`;
  const time: string = ms === undefined ? "" : ` in ${Math.round(ms)} ms`;
  return `${state}${time}: ${name}${reason === undefined ? "" : `\n${reason}`}`;
}
