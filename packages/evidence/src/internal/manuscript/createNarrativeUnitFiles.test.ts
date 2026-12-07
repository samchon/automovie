import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createNarrativeUnitFiles } from "./createNarrativeUnitFiles";

describe("createNarrativeUnitFiles", (): void => {
  test("selects complete-work and first-part-pilot globs per narrative layer", (): void => {
    const full = { mode: "complete-work" } as const;
    const pilot = { mode: "first-part-pilot", part: "001-opening" } as const;
    assert.deepEqual(
      createNarrativeUnitFiles({ layer: "treatments", scope: full }),
      ["treatments/???-*.md"],
    );
    assert.deepEqual(
      createNarrativeUnitFiles({ layer: "scripts", scope: full }),
      ["scripts/*/???-*.md"],
    );
    assert.deepEqual(
      createNarrativeUnitFiles({ layer: "screenplay", scope: full }),
      ["screenplay/*/???-*.md", "screenplay/*/*/???-*.md"],
    );
    assert.deepEqual(
      createNarrativeUnitFiles({ layer: "scripts", scope: pilot }),
      ["scripts/001-opening/???-*.md"],
    );
    assert.deepEqual(
      createNarrativeUnitFiles({ layer: "screenplay", scope: pilot }),
      ["screenplay/001-opening/*/???-*.md"],
    );
  });

  test("refuses malformed first-part pilot directory names", (): void => {
    for (const part of ["002-second", "001-BadCase", "001-*", ""])
      assert.throws(
        () =>
          createNarrativeUnitFiles({
            layer: "screenplay",
            scope: {
              mode: "first-part-pilot",
              part: part as `001-${string}`,
            },
          }),
        /001-lower-kebab-case part directory/u,
        part,
      );
  });
});
