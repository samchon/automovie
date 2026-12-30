import { EvidenceMarkdownAdapter, type IEvidenceDeclaration, type IEvidenceInventory } from "@wrtnlabs/evidence";
import { createHash } from "node:crypto";
import * as path from "node:path";
import type { API } from "typescript/sync";

import { testCitationErrors } from "./testCitationErrors.ts";

const placeTarget = ".agents/skills/contracts/clauses.md#api-composition";

/** Comments may attach to a heading. Only the heading's own host starts at its physical site. */
export function predicateAnswers(
  inventory: IEvidenceInventory,
): { declaration: IEvidenceDeclaration; heading: boolean; place: boolean }[] {
  const sources = new Map(inventory.sources.map(({ physicalPath, content }) => [physicalPath, content]));
  const hosts = new Map(inventory.hosts.map((host) => [host.id, host]));
  const headings = new Map(inventory.units
    .filter(({ symbol }) => symbol === "h2" || symbol === "h3" || symbol === "h4")
    .flatMap(({ sites }) => sites.map((site) => [site.id, site.range.start.offset] as const)));
  return inventory.declarations.map((declaration) => {
    const { hostId, location, target, satisfied } = declaration;
    const host = hosts.get(hostId);
    const heading = !!host?.siteId && host.file === location.file &&
      headings.get(host.siteId) === host.range.start.offset;
    // Only Environments prescribes the exact H2. Other packages may use any supported answer heading.
    const place = heading && target === placeTarget && typeof satisfied === "boolean" &&
      host.range.start.offset === location.range?.start.offset &&
      sources.get(location.file)?.slice(host.range.start.offset, host.range.end.offset)
        .split(/\r?\n/u, 1)[0] === "## @evidence " + placeTarget;
    return { declaration, heading, place };
  });
}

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

/** Check citations in satisfied answers only. Reviews and false answers can name missing work. */
export async function statementCitationErrors(
  api: API,
  statement: string,
  readTest: (file: string) => string | undefined,
): Promise<string[]> {
  const inventory = await markdown(statement);
  const errors: string[] = [];
  const clauses = new Map<number, string>();
  for (const { declaration, heading, place } of predicateAnswers(inventory)) {
    if (declaration.target === placeTarget && !place)
      errors.push("Expected place answer under ## @evidence " + placeTarget + " ending with one standalone status");
    else if (heading && declaration.satisfied === true)
      clauses.set(declaration.location.range!.start.line, declaration.reason);
  }

  // Only the original answer can authorize a citation. A citation alone leaves
  // a heading with a missing reason, in which case the second parse supplies its status.
  const indexed = citationText(statement, inventory);
  if (indexed !== statement) {
    const bare = new Set(inventory.diagnostics
      .filter(({ code }) => code === "missing-evidence-reason")
      .map(({ location }) => location?.range?.start.line));
    for (const { declaration, heading, place } of predicateAnswers(await markdown(indexed))) {
      const line = declaration.location.range!.start.line;
      if (!heading || declaration.satisfied !== true) continue;
      if (clauses.has(line) || (bare.has(line) && (declaration.target !== placeTarget || place)))
        clauses.set(line, declaration.reason);
    }
  }
  const citations = [...clauses].sort(([left], [right]) => left - right)
    .flatMap(([, reason]) => citationsIn(reason));
  return [...errors, ...testCitationErrors(api, citations, readTest)];
}
