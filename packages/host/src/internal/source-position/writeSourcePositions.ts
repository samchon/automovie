import { stripTypeScriptTypes } from "node:module";

import type { ISyntaxNode } from "./ISyntaxNode";

/**
 * Write into each declaration of a source where it stands, so that no author
 * types a file and a line.
 *
 * A declaration is an object literal that names an `id` and either states its
 * `type` or is the argument of a call, as builders take it. Its position is
 * written first, so a `location` that the literal states or spreads wins. A
 * literal that only names something else, with nothing beside `type`, `id` and
 * `scope`, gets none. Every line keeps its number.
 *
 * A source that Node cannot read by removing its types comes back unchanged.
 *
 * @reference [Babel](https://github.com/babel/babel): its JSX source plugin
 *   writes file, line and column into each element
 * @param source The source as its author wrote it.
 * @param file The name that a finding gives the source.
 * @param parse Reads JavaScript as an ESTree program.
 */
export function writeSourcePositions(
  source: string,
  file: string,
  parse: (code: string) => ISyntaxNode,
): string {
  if (!/\bid\b/u.test(source)) return source;
  let program: ISyntaxNode;
  try {
    // Types become blanks, so every offset is that of the source.
    program = parse(
      /\.[cm]?ts$/u.test(file) ? stripTypeScriptTypes(source) : source,
    );
  } catch {
    // The loader reports the fault with its own message.
    return source;
  }
  const places: number[] = [];
  visit(program, false);
  if (places.length === 0) return source;

  const lines: number[] = [0];
  for (const { index } of source.matchAll(/\r\n|[\n\r\u2028\u2029]/gu))
    lines.push(index + (source.startsWith("\r\n", index) ? 2 : 1));
  const name: string = JSON.stringify(file);
  let written: string = "";
  let copied: number = 0;
  let line: number = 0;
  for (const place of places.sort((left, right) => left - right)) {
    while (line + 1 < lines.length && lines[line + 1]! <= place) ++line;
    written +=
      `${source.slice(copied, place + 1)}location:{file:${name},line:${line + 1},column:${place - lines[line]! + 1}},`;
    copied = place + 1;
  }
  return written + source.slice(copied);

  function visit(value: unknown, argument: boolean): void {
    if (Array.isArray(value)) {
      for (const item of value) visit(item, argument);
      return;
    }
    if (!isNode(value)) return;
    if (value.type === "ObjectExpression" && declares(value, argument))
      places.push(value["start"] as number);
    for (const [field, child] of Object.entries(value))
      visit(child, field === "arguments" && value.type === "CallExpression");
  }
}

/** Whether an object literal declares something, by the names of its fields. */
function declares(literal: ISyntaxNode, argument: boolean): boolean {
  const names: Set<string> = new Set();
  let spreads: boolean = false;
  for (const property of literal["properties"] as readonly ISyntaxNode[]) {
    if (property.type !== "Property") {
      spreads = true;
      continue;
    }
    if (property["computed"] === true) continue;
    const { name, value } = property["key"] as ISyntaxNode;
    names.add(String(name ?? value));
  }
  if (!names.has("id") || names.has("location")) return false;
  if (!names.has("type")) return argument;
  return spreads || [...names].some((name) => !NAMING.has(name));
}

function isNode(value: unknown): value is ISyntaxNode {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    typeof value.type === "string"
  );
}

/** The fields of a record that only names a declaration. */
const NAMING: ReadonlySet<string> = new Set(["type", "id", "scope"]);
