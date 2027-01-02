import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { basename } from "node:path";
import { afterAll, describe, test } from "vitest";

import type { IArchetypeCase } from "./IArchetypeCase";
import * as files from "./index";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { checkArchetypeCase } from "./internal/checkArchetypeCase";
import { listArchetypeCases } from "./listArchetypeCases";

afterAll(() => archetypeFamilyCompiler.close());

test("every file of cases is listed", (): void => {
  assert.deepEqual(
    Object.keys(files).sort(),
    readdirSync(__dirname)
      .filter((file: string): boolean =>
        file.endsWith("Cases.ts") && file !== "listArchetypeCases.ts")
      .map((file: string): string => basename(file, ".ts"))
      .sort(),
  );
});

const PART_MODEL_CASES: readonly string[] = [
  "target-part-dartboard",
  "click-pen-part-pressed",
  "door-hardware-knob",
];

// Run one case with `-t "<its name>"`.
describe("a case keeps its promises", (): void => {
  const cases = listArchetypeCases();
  test.each(
    PART_MODEL_CASES.map((name: string): readonly [string, IArchetypeCase] => [
      name,
      cases[name]!,
    ]),
  )(
    "%s",
    (_name: string, one: IArchetypeCase): void => {
      assert.deepEqual(checkArchetypeCase(one), []);
    },
  );
});
