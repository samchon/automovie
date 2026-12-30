import assert from "node:assert/strict";
import { test } from "vitest";

import { removeMarkdownReferences } from "./removeMarkdownReferences.ts";

test("removes maintainer sources without dropping production citations or other comments", () => {
  const note = "<!-- Source: A published standard. -->";
  const kept = [
    "<!-- @evidence a.md#rule Applies here. (satisfied: true) -->",
    "<!-- Preserve this instruction. -->",
    "```md",
    note,
    "```",
  ].join("\n");
  assert.equal(removeMarkdownReferences(`# Guide\n\n${note}\n\n${kept}`), `# Guide\n\n${kept}`);
});

test("keeps a shorter fence inside the sample and resumes stripping after a longer fence", (): void => {
  const note: string = "<!-- @reference note -->";
  for (const marker of ["~", "`"]) {
    const example: string = [
      `   ${marker.repeat(4)}md`,
      marker.repeat(3),
      note,
      `  ${marker.repeat(5)}\t`,
    ].join("\r");
    assert.equal(removeMarkdownReferences(`${example}\r${note}\rBody\n`), `${example}\rBody\n`);
  }
});

test("retains the first blank line verbatim when both neighbours contain whitespace", (): void => {
  assert.equal(
    removeMarkdownReferences("A\r\n \t\r\n<!-- @reference note -->\n\t \nB"),
    "A\r\n \t\r\nB",
  );
});

test("removes source notes and keeps identical fenced examples and spacing", () => {
  const source: string = [
    "before",
    "",
    "<!-- @reference authored note -->",
    "",
    "```md",
    "<!-- @reference fenced example -->",
    "```",
    "after",
    "",
  ].join("\n");
  const expected: string = [
    "before",
    "",
    "```md",
    "<!-- @reference fenced example -->",
    "```",
    "after",
    "",
  ].join("\n");
  assert.equal(removeMarkdownReferences(source), expected);
});

test("keeps the surrounding text of a note wherever it stands", () => {
  const note: string = "<!-- @reference note -->";
  const cases: readonly [string, string][] = [
    // Directly under a heading, with no blank line on either side.
    [`# Title\n${note}\nBody\n`, "# Title\nBody\n"],
    // A blank line on one side only stays.
    [`# Title\n\n${note}\nBody\n`, "# Title\n\nBody\n"],
    [`# Title\n${note}\n\nBody\n`, "# Title\n\nBody\n"],
    // The last line, with or without its line break.
    [`Body\n\n${note}`, "Body\n\n"],
    [`Body\n${note}\n`, "Body\n"],
    // CRLF line breaks.
    [`A\r\n\r\n${note}\r\n\r\nB\r\n`, "A\r\n\r\nB\r\n"],
    // A backtick run does not close a tilde fence, so the note stays inside it.
    [`~~~\n\`\`\`\n${note}\n~~~\n`, `~~~\n\`\`\`\n${note}\n~~~\n`],
    // Indented by four spaces, it is no note line.
    [`    ${note}\n`, `    ${note}\n`],
  ];
  for (const [source, expected] of cases)
    assert.equal(removeMarkdownReferences(source), expected);
});
