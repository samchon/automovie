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
  const lines: string[] = text.split(/\r?\n/u).map((line: string): string => {
    const mark: string | undefined = /^ {0,3}(`{3,}(?=[^`]*$)|~{3,})/u.exec(line)?.[1];
    if (fence === undefined) {
      fence = mark;
      return mark === undefined ? line : "```";
    }
    if (mark?.startsWith(fence) && line.trim() === mark) fence = undefined;
    return "```";
  });
  const headings: number[] = [...lines.keys()].filter(
    (index: number): boolean => /^ {0,3}##?(?:[ \t]|$)/u.test(lines[index]!),
  );
  const sections: number[] = headings.filter((index: number): boolean =>
    /^ *##/u.test(lines[index]!),
  );
  if (sections.length === 0) return ["1: no section"];
  return sections.flatMap((start: number): string[] => {
    const body: string[] = lines
      .slice(start + 1, headings.find((index: number): boolean => index > start))
      .filter((line: string): boolean => line.trim() !== "");
    const last: string | undefined = body.at(-1);
    const count: number = body.filter((line: string): boolean => SATISFIED_LINE.test(line)).length;
    const place: string = `${start + 1}: ${lines[start]!.trim()}`;
    if (count === 0) return [`${place}: missing`];
    if (count > 1 || !/^- satisfied: (?:true|false)$/u.test(last!))
      return [`${place}: malformed`];
    if (last === "- satisfied: true") return [];
    return [`${place}: false: ${body.slice(0, -1).join(" ").replace(/\s+/gu, " ").trim().slice(0, 160)}`];
  });
}
