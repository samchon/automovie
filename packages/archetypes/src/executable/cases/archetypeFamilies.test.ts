import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import type { IArchetypeFamily } from "./internal/IArchetypeFamily";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { inspectArchetypeFamilyBands } from "./internal/inspectArchetypeFamilyBands";
import { inspectArchetypeFamilyDefault } from "./internal/inspectArchetypeFamilyDefault";
import { inspectArchetypeFamilyFaults } from "./internal/inspectArchetypeFamilyFaults";
import { listArchetypeFamilies } from "./internal/listArchetypeFamilies";

afterAll(() => archetypeFamilyCompiler.close());

// Run one family with `-t "<its export name>"`.
const FAMILIES: [string, IArchetypeFamily][] = Object.entries(
  listArchetypeFamilies(),
);

describe("a family builds a sound model of any seed", (): void => {
  test.each(FAMILIES)("%s", (_name: string, family: IArchetypeFamily): void => {
    assert.deepEqual(inspectArchetypeFamilyDefault(family), []);
  });
});

describe("a family honours the smallest and the largest of each dimension", (): void => {
  test.each(FAMILIES)("%s", (_name: string, family: IArchetypeFamily): void => {
    assert.deepEqual(inspectArchetypeFamilyBands(family), []);
  });
});

describe("a family reports a dimension outside its band", (): void => {
  test.each(FAMILIES)("%s", (_name: string, family: IArchetypeFamily): void => {
    assert.deepEqual(inspectArchetypeFamilyFaults(family), []);
  });
});
