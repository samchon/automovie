import { wrapHelpText } from "./wrapHelpText";

/** Write a term and its text in two columns of an 80-column terminal. */
export function formatHelpRows(
  rows: readonly (readonly [term: string, text: string])[],
): string[] {
  const indent: number =
    Math.max(...rows.map(([term]: readonly [string, string]): number => term.length)) +
      4;
  return rows.flatMap(([term, text]: readonly [string, string]): string[] =>
    wrapHelpText(text, 80 - indent).map(
      (line: string, index: number): string =>
        `${(index === 0 ? `  ${term}` : "").padEnd(indent)}${line}`,
    ),
  );
}
