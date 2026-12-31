import assert from "node:assert/strict";
import { test } from "vitest";

import { planScaffoldFiles } from "./planScaffoldFiles";

test("ships every tracked file of each layer in code-unit order and nothing else", () => {
  // Code units: "_" 0x5F < "a" 0x61 < "챕" 0xCC55, and "Z" 0x5A comes first.
  assert.deepEqual(
    planScaffoldFiles(
      [
        "production/챕.md",
        "production/a.js",
        "production/_gitignore",
        "production/Z/types.d.ts",
        "production/docs/_gitignore",
        "workspace/README.md",
      ],
      ["unnamed.md"],
    ),
    {
      instructions: [],
      production: [
        { source: "scaffold/production/Z/types.d.ts", target: "Z/types.d.ts" },
        { source: "scaffold/production/_gitignore", target: ".gitignore" },
        { source: "scaffold/production/a.js", target: "a.js" },
        { source: "scaffold/production/docs/_gitignore", target: "docs/_gitignore" },
        { source: "scaffold/production/챕.md", target: "챕.md" },
      ],
      workspace: [
        { source: "scaffold/workspace/README.md", target: "README.md" },
      ],
    },
  );
});

test("expands a placeholder to the tracked page or folder it names", () => {
  const { instructions } = planScaffoldFiles(
    [
      "instructions/.agents/skills/$prompting",
      "instructions/.agents/skills/development/$repair.md",
      "instructions/archive/.agents/skills/$prompting",
      "instructions/.agents/skills/$..",
    ],
    [
      "prompting/SKILL.md",
      "prompting-notes/SKILL.md",
      "prompting/deep/page.md",
      "development/repair.md",
    ],
  );
  assert.deepEqual(
    instructions.map(({ source, target }): [string, string] => [source, target]),
    [
      ["scaffold/instructions/.agents/skills/$..", ".agents/skills/$.."],
      ["generated/skills/prompting/SKILL.md", ".agents/skills/prompting/SKILL.md"],
      ["generated/skills/prompting/deep/page.md", ".agents/skills/prompting/deep/page.md"],
      ["generated/skills/development/repair.md", ".agents/skills/development/repair.md"],
      [
        "scaffold/instructions/archive/.agents/skills/$prompting",
        "archive/.agents/skills/$prompting",
      ],
    ],
  );
});

test("expands only a final skill name under nonempty folders", () => {
  const { instructions } = planScaffoldFiles(
    [
      "instructions/.agents/skills/a/b/$page.md",
      "instructions/.agents/skills/a//b/$page.md",
      "instructions/.agents/skills/a/$b/page.md",
    ],
    ["a/b/page.md"],
  );
  assert.deepEqual(instructions, [
    { source: "scaffold/instructions/.agents/skills/a/$b/page.md", target: ".agents/skills/a/$b/page.md" },
    { source: "scaffold/instructions/.agents/skills/a//b/$page.md", target: ".agents/skills/a//b/$page.md" },
    { source: "generated/skills/a/b/page.md", target: ".agents/skills/a/b/page.md" },
  ]);
});

test("refuses a placeholder that names no skill and a file outside every layer", () => {
  assert.throws(
    () => planScaffoldFiles(["instructions/.agents/skills/$gone.md"], ["gone"]),
    /\$gone\.md names no repository skill/u,
  );
  for (const file of ["notes.md", "toString/notes.md"])
    assert.throws(
      () => planScaffoldFiles([file], []),
      /belongs to no scaffold layer/u,
    );
});

test("reads each repository skill once across multiple placeholders", () => {
  const raw: readonly string[] = [
    "prompting/SKILL.md",
    "prompting/deep/page.md",
    "development/repair.md",
    "optimization/work.md",
    "visual-debugging/SKILL.md",
  ];
  const counts: number[] = raw.map((): number => 0);
  const skills: string[] = [];
  raw.forEach((value: string, index: number): void => {
    Object.defineProperty(skills, index, {
      enumerable: true,
      get(): string {
        counts[index] = counts[index]! + 1;
        return value;
      },
    });
  });
  skills.length = raw.length;
  const { instructions } = planScaffoldFiles(
    [
      "instructions/.agents/skills/$prompting",
      "instructions/.agents/skills/development/$repair.md",
      "instructions/.agents/skills/$optimization",
      "instructions/.agents/skills/$visual-debugging",
    ],
    skills,
  );
  assert.equal(instructions.length, 5);
  assert.deepEqual(counts, [1, 1, 1, 1, 1]);
});
