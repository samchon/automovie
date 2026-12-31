import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { ProductionWorkflowFixture } from "../test/evidence/ProductionWorkflowFixture";
import { findLayer } from "./findLayer";
import { validateLayerOutline } from "./validateLayerOutline";

const OUTLINE: string = "outline/index.md";

/** Validate an outline over settings files whose H1 is their given title. */
function validate(files: Readonly<Record<string, string>>, outline?: string): void {
  ProductionWorkflowFixture.withRoot((root: string): void => {
    for (const [file, text] of Object.entries(files))
      ProductionWorkflowFixture.write(root, `docs/body/settings/${file}`, text);
    if (outline !== undefined)
      ProductionWorkflowFixture.write(root, `docs/body/settings/${OUTLINE}`, outline);
    validateLayerOutline(
      root,
      findLayer(ProductionWorkflowFixture.story(root, "long"), "settings"),
      OUTLINE,
    );
  });
}

test("accepts any folder in the order the outline gives, and reads no comment or example as structure", (): void => {
  assert.doesNotThrow((): void =>
    validate(
      {
        "vehicles/crane.md": "\uFEFF# The Crane {#crane}\n\n## Reach {#reach}\n",
        "cast/mira.md": "# Mira <!-- lead -->\n",
        "loose.md": "# Loose\n",
      },
      [
        "\uFEFF# Outline",
        "<!--",
        "### Ignored {#ignored}",
        "-->",
        "```md",
        "### Ignored {#fence}",
        "```",
        "## Machines",
        "### The Crane {#vehicles--crane}",
        "## People",
        "### Mira {#cast--mira}",
        "",
      ].join("\n"),
    ),
  );
});

test("keeps numbered files in ascending order at any width", (): void => {
  const files: Readonly<Record<string, string>> = {
    "1-a/090-x.md": "# X\n",
    "1-a/1000-y.md": "# Y\n",
    "020-b/1-z.md": "# Z\n",
  };
  const outline = (...entries: string[]): string =>
    `# Outline\n\n## Part\n\n${entries.join("\n")}\n`;
  const x: string = "### X {#1-a--090-x}";
  const y: string = "### Y {#1-a--1000-y}";
  const z: string = "### Z {#020-b--1-z}";
  assert.doesNotThrow((): void => validate(files, outline(x, y, z)));
  const wide: Readonly<Record<string, string>> = {
    "9007199254740992-a.md": "# A\n",
    "09007199254740993-b.md": "# B\n",
  };
  const a: string = "### A {#9007199254740992-a}";
  const b: string = "### B {#09007199254740993-b}";
  assert.doesNotThrow((): void => validate(wide, outline(a, b)));
  assert.throws((): void => validate(wide, outline(b, a)), /distinct numbers/u);
  assert.throws((): void => validate(files, outline(y, x, z)), /1000-y\.md comes before 090-x\.md/u);
  assert.throws((): void => validate(files, outline(z, x, y)), /020-b comes before 1-a/u);
  assert.throws(
    (): void =>
      validate(
        { "1-a/x.md": "# X\n", "001-b/y.md": "# Y\n" },
        outline("### X {#1-a--x}", "### Y {#001-b--y}"),
      ),
    /distinct numbers/u,
  );
});

test("refuses a missing outline, an empty part, an unknown, repeated or missing entry and a wrong title", (): void => {
  const files: Readonly<Record<string, string>> = { "cast/hero.md": "# Hero\n" };
  const cases: readonly [outline: string | undefined, message: RegExp][] = [
    [undefined, /settings outline is required/u],
    ["## Core\n\n### Hero {#cast--hero}\n", /must start with one H1/u],
    ["# O\n", /part is empty/u],
    ["# O\n\n## Empty\n", /part is empty/u],
    ["# O\n\n### Hero {#cast--hero}\n", /needs an H2 part/u],
    ["# O\n\n## C\n\n### Hero {#cast--hero}\n\n#### Deep\n", /H2 parts and H3 file entries/u],
    ["# O\n\n## C\n\n### Hero {#cast--other}\n", /names no settings file/u],
    ["# O\n\n## C\n\n### Villain {#cast--hero}\n", /must equal its single H1/u],
    ["# O\n\n## C\n\n### Hero {#cast--hero}\n\n### Hero {#cast--hero}\n", /name every file once/u],
  ];
  for (const [outline, message] of cases)
    assert.throws((): void => validate(files, outline), message);
  assert.throws(
    (): void =>
      validate(
        { ...files, "vehicles/crane.md": "# Crane\n" },
        "# O\n\n## C\n\n### Hero {#cast--hero}\n",
      ),
    /vehicles\/crane\.md has none/u,
  );
});

test("checks missing outline entries by set lookup instead of linear scans", (): void => {
  const files: Record<string, string> = {};
  const entries: string[] = [];
  for (let i: number = 1; i <= 20; ++i) {
    const pad: string = String(i).padStart(2, "0");
    files[`cast/${pad}-person.md`] = `# Person ${pad}\n`;
    entries.push(`### Person ${pad} {#cast--${pad}-person}`);
  }
  const outline: string = `# Outline\n\n## Cast\n\n${entries.join("\n")}\n`;
  const includes = vi.spyOn(Array.prototype, "includes");
  try {
    validate(files, outline);
    const fileScans: number = includes.mock.calls.filter(
      ([arg]: readonly unknown[]): boolean =>
        typeof arg === "string" && arg.startsWith("cast/"),
    ).length;
    assert.equal(fileScans, 0);
  } finally {
    includes.mockRestore();
  }
  // Control: removing one entry from the outline still reports it missing.
  const incomplete: string = `# Outline\n\n## Cast\n\n${entries.slice(0, -1).join("\n")}\n`;
  assert.throws((): void => validate(files, incomplete), /cast\/20-person\.md has none/u);
});
