import type { ISatisfiedInspection } from "./ISatisfiedInspection.ts";
import type { ISatisfiedProblem } from "./ISatisfiedProblem.ts";

/**
 * Finds the `##` sections of a statement document that do not end with
 * `- satisfied: true`.
 *
 * Headings and code fences follow the Evidence checker's Markdown rules: up to
 * three leading spaces, a blank after the hashes, and a fence that only a run
 * of the same marker, at least as long, closes. A section ends at the next `#`
 * or `##` heading, so deeper headings belong to it. A line inside a fence is
 * neither a heading nor a `satisfied` line.
 *
 * @param text Content of the document, with LF or CRLF line ends.
 */
export function inspectSatisfiedLines(text: string): ISatisfiedInspection {
  const lines: string[] = text.split(/\r?\n/u);
  const fenced: boolean[] = markFences(lines);
  const bounds: number[] = [];
  const starts: number[] = [];
  for (let index: number = 0; index < lines.length; ++index) {
    const hashes: string | undefined = fenced[index] ? undefined : /^ {0,3}(#{1,2})(?:[ \t]|$)/u.exec(lines[index]!)?.[1];
    if (hashes === undefined) continue;
    bounds.push(index);
    if (hashes === "##") starts.push(index);
  }
  if (starts.length === 0)
    return {
      sections: 0,
      problems: [
        {
          kind: "no section",
          line: 1,
          heading: lines[0]!.trim(),
          text: "",
        },
      ],
    };
  const problems: ISatisfiedProblem[] = [];
  for (const start of starts) {
    const end: number = bounds.find((bound: number): boolean => bound > start) ?? lines.length;
    const problem: ISatisfiedProblem | null = inspectSection(lines, fenced, start, end);
    if (problem !== null) problems.push(problem);
  }
  return { sections: starts.length, problems };
}

/** Judges the section whose heading is at `start` and that ends before `end`. */
function inspectSection(
  lines: readonly string[],
  fenced: readonly boolean[],
  start: number,
  end: number,
): ISatisfiedProblem | null {
  const heading: string = lines[start]!.trim();
  const found: number[] = [];
  let last: number = start;
  for (let index: number = start + 1; index < end; ++index) {
    if (lines[index]!.trim() !== "") last = index;
    if (!fenced[index] && isSatisfiedLine(lines[index]!)) found.push(index);
  }
  if (found.length === 0) return { kind: "missing", line: start + 1, heading, text: "" };
  const only: string = lines[found[0]!]!;
  if (found.length === 1 && found[0] === last) {
    if (only === "- satisfied: true") return null;
    if (only === "- satisfied: false")
      return {
        kind: "false",
        line: last + 1,
        heading,
        text: lines.slice(start + 1, last).join(" ").replace(/\s+/gu, " ").trim(),
      };
  }
  return {
    kind: "malformed",
    line: found[0]! + 1,
    heading,
    text: found.map((index: number): string => JSON.stringify(lines[index]!)).join(", "),
  };
}

/**
 * Whether a line is meant as the `satisfied` line, in any spelling.
 *
 * The word must open the line, after an optional list marker and emphasis, and
 * be followed by a separator, a value or nothing. Prose that uses the word is
 * therefore no `satisfied` line.
 */
function isSatisfiedLine(line: string): boolean {
  return /^\s*(?:[-*+]\s*)?[*_`]*satisfied[*_`]*\s*(?:[:=]|(?:true|false|yes|no)?[*_`.]*\s*$)/iu.test(line);
}

/** Marks the lines of fenced code, its opening and closing fences included. */
function markFences(lines: readonly string[]): boolean[] {
  let open: string | undefined;
  return lines.map((line: string): boolean => {
    const match: RegExpExecArray | null = /^ {0,3}(`{3,}|~{3,})(.*)$/u.exec(line);
    if (open === undefined) {
      if (match === null || (match[1]![0] === "`" && match[2]!.includes("`"))) return false;
      open = match[1]!;
      return true;
    }
    if (match !== null && match[1]!.startsWith(open) && match[2]!.trim() === "") open = undefined;
    return true;
  });
}
