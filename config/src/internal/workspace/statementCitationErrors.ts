import { EvidenceMarkdownAdapter, type IEvidenceInventory } from "@wrtnlabs/evidence";
import { createHash } from "node:crypto";
import * as path from "node:path";
import type { API } from "typescript/sync";

import { PLACE_TARGET } from "./PLACE_TARGET.ts";
import { predicateAnswers } from "./predicateAnswers.ts";
import { testCitationErrors } from "./testCitationErrors.ts";

/** Use the checker's Markdown grammar for heading boundaries, examples, inline code and HTML reviews. */
async function markdown(content: string): Promise<IEvidenceInventory> {
  const display = "predicate.md";
  const absolute = path.resolve(display);
  return new EvidenceMarkdownAdapter().analyze({
    root: { declared: ".", absolute: process.cwd(), display: "." },
    files: [{
      id: absolute,
      physicalPath: absolute,
      fingerprintPath: display,
      content,
      digest: createHash("sha256").update(content).digest("hex"),
      addresses: [{ absolute, relative: display, display }],
    }],
    complete: true,
    dependencies: [],
    diagnostics: [],
  });
}

/**
 * The adapter skips code-only lines and masks a leading comment as indentation.
 * Mark only those citations as prose. Keep all other comment boundaries intact,
 * since removing a comment can turn ordinary text into a heading or a fence.
 */
function citationText(statement: string, inventory: IEvidenceInventory): string {
  const comments = inventory.annotationRanges.flatMap(({ range }) =>
    range && statement.startsWith("<!--", range.start.offset) ? [range] : []);
  const characters = statement.split("");
  for (const { start, end } of comments)
    for (let i = start.offset; i < end.offset; ++i)
      if (characters[i] !== "\n" && characters[i] !== "\r") characters[i] = "\u00a0";

  const markers = new Set<number>();
  const prefixes = new Set<number>();
  for (const match of characters.join("").matchAll(/[^\r\n]+/gu)) {
    const line = match[0];
    const index = match.index;
    if (!/\.test\.tsx?\b/u.test(line) || /^(?: {4}| {0,3}\t)/u.test(line)) continue;
    const start = line.search(/\S/u);
    if (statement.slice(index, index + start).trim()) {
      // A real comment prefix cannot introduce a heading. Leave leading markup
      // unprefixed so the adapter still recognizes its rendered blocks.
      for (let i = index; i < index + start; ++i) prefixes.add(i);
      if (line[start] !== "<") markers.add(index);
    } else if (line[start] === "\x60" && /\.test\.tsx?\b.*\x60/u.test(line)) markers.add(index);
  }
  if (!markers.size && !prefixes.size) return statement;
  for (const { start, end } of comments)
    if (!prefixes.has(end.offset - 1))
      for (let i = start.offset; i < end.offset; ++i) characters[i] = statement[i]!;
  for (const index of markers) characters[index] = "- " + characters[index];
  return characters.join("");
}

/** Markdown destinations end at the matching parenthesis, before any optional link title. */
function linkFragment(text: string): string {
  let depth = 0;
  let end = 0;
  for (; end < text.length; ++end) {
    const c = text[end]!;
    if (/\s/u.test(c) || (c === ")" && !depth)) break;
    if (c === "(") ++depth;
    if (c === ")") --depth;
  }
  const fragment = text.slice(0, end);
  try {
    return decodeURIComponent(fragment);
  } catch {
    return fragment;
  }
}

/** A code span quotes the entire case name. A prose path must end at a token boundary. */
function citationsIn(reason: string): [string, string | undefined][] {
  const citations: [string, string | undefined][] = [];
  const reference = /(^|\]\(|[\s(\x60])((?:packages\/[\w-]+\/)?src\/[\w/.-]+\.test\.tsx?)(?=$|[\s\x60#),;:!?]|\.(?=$|\s))/gmu;
  for (const match of reason.matchAll(reference)) {
    const tail = reason.slice(match.index + match[0].length);
    let title: string | undefined;
    if (tail.startsWith("#")) {
      const fragment = tail.slice(1);
      if (match[1] === "](") title = linkFragment(fragment);
      else if (match[1] === "\x60") title = fragment.split(/[\x60\r\n]/u, 1)[0];
      else title = fragment.split(/[\s\x60)]/u, 1)[0]!.replace(/[.,;:!?]+$/u, "");
    }
    citations.push([match[2]!, title]);
  }
  return citations;
}

/** Check answer structure independently of any references supplied in the text. */
export async function statementCitationErrors(
  api: API,
  statement: string,
  readTest: (file: string) => string | undefined,
): Promise<string[]> {
  const inventory = await markdown(statement);
  const errors: string[] = [];
  const clauses = statement.includes(".test.ts") ? new Map<number, string>() : undefined;
  for (const { declaration, heading, place } of predicateAnswers(inventory)) {
    if (declaration.target === PLACE_TARGET && !place)
      errors.push("Expected place answer under ## @evidence " + PLACE_TARGET + " ending with one standalone status");
    else if (heading && declaration.satisfied === true)
      clauses?.set(declaration.location.range!.start.line, declaration.reason);
  }
  if (!clauses) return errors;

  // Check only explicit references in satisfied answers. A citation alone leaves
  // a heading with a missing reason, in which case the second parse supplies its status.
  const indexed = citationText(statement, inventory);
  if (indexed !== statement) {
    const bare = new Set(inventory.diagnostics
      .filter(({ code }) => code === "missing-evidence-reason")
      .map(({ location }) => location?.range?.start.line));
    for (const { declaration, heading, place } of predicateAnswers(await markdown(indexed))) {
      const line = declaration.location.range!.start.line;
      if (!heading || declaration.satisfied !== true) continue;
      if (clauses.has(line) || (bare.has(line) && (declaration.target !== PLACE_TARGET || place)))
        clauses.set(line, declaration.reason);
    }
  }
  const citations = [...clauses].sort(([left], [right]) => left - right)
    .flatMap(([, reason]) => citationsIn(reason));
  return [...errors, ...testCitationErrors(api, citations, readTest)];
}
