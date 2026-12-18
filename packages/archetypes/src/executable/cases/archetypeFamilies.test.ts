import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IArchetypeFamily } from "./internal/IArchetypeFamily";
import { inspectArchetypeFamilyBands } from "./internal/inspectArchetypeFamilyBands";
import { inspectArchetypeFamilyDefault } from "./internal/inspectArchetypeFamilyDefault";
import { inspectArchetypeFamilyRefusals } from "./internal/inspectArchetypeFamilyRefusals";
import { listArchetypeFamilies } from "./internal/listArchetypeFamilies";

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

describe("a family refuses a dimension outside its band", (): void => {
  test.each(FAMILIES)("%s", (_name: string, family: IArchetypeFamily): void => {
    assert.deepEqual(inspectArchetypeFamilyRefusals(family), []);
  });
});
