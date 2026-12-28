import { SATISFIED_LINE } from "./SATISFIED_LINE.ts";

/**
 * Lists the `##` sections of a statement document that do not end with
 * `- satisfied: true`, each as its line, heading and fault.
 *
 * A section ends at the next `#` or `##` heading. Fenced code holds neither a
 * heading nor a `satisfied` line.
 */
export function inspectSatisfiedLines(text: string): string[] {
  let fence: string | undefined;
  const lines: string[] = text.split(LINE_BREAK).map((line: string): string => {
    const mark: string | undefined = FENCE_MARK.exec(line)?.[1];
    if (fence === undefined) {
      fence = mark;
      return mark === undefined ? line : "```";
    }
    if (mark?.startsWith(fence) && line.trim() === mark) fence = undefined;
    return "```";
  });
  const headings: number[] = [];
  for (let i: number = 0; i < lines.length; ++i)
    if (ANY_HEADING.test(lines[i]!)) headings.push(i);
  const problems: string[] = [];
  let sectionCount: number = 0;
  for (let i: number = 0; i < headings.length; ++i) {
    const start: number = headings[i]!;
    if (!SECTION_HEADING.test(lines[start]!)) continue;
    ++sectionCount;
    const end: number | undefined = headings[i + 1];
    const body: string[] = lines
      .slice(start + 1, end)
      .filter((line: string): boolean => line.trim() !== "");
    const last: string | undefined = body.at(-1);
    let count: number = 0;
    for (const line of body) if (SATISFIED_LINE.test(line)) ++count;
    const place: string = `${start + 1}: ${lines[start]!.trim()}`;
    if (count === 0) problems.push(`${place}: missing`);
    else if (count > 1 || !EXACT_SATISFIED.test(last!))
      problems.push(`${place}: malformed`);
    else if (last !== "- satisfied: true")
      problems.push(
        `${place}: false: ${body.slice(0, -1).join(" ").replace(WHITESPACE, " ").trim().slice(0, 160)}`,
      );
  }
  return sectionCount === 0 ? ["1: no section"] : problems;
}

const LINE_BREAK: RegExp = /\r?\n/u;
const FENCE_MARK: RegExp = /^ {0,3}(`{3,}(?=[^`]*$)|~{3,})/u;
const ANY_HEADING: RegExp = /^ {0,3}##?(?:[ \t]|$)/u;
const SECTION_HEADING: RegExp = /^ *##/u;
const EXACT_SATISFIED: RegExp = /^- satisfied: (?:true|false)$/u;
const WHITESPACE: RegExp = /\s+/gu;
