import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import type { IArchetypeFamily } from "./internal/IArchetypeFamily";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { inspectArchetypeFamilyDefault } from "./internal/inspectArchetypeFamilyDefault";
import { inspectArchetypeFamilySizes } from "./internal/inspectArchetypeFamilySizes";
import { listArchetypeFamilies } from "./internal/listArchetypeFamilies";

afterAll(() => archetypeFamilyCompiler.close());

// Run one family with `-t "<its export name>"`.
const FAMILIES: [string, IArchetypeFamily][] = Object.entries(
  listArchetypeFamilies(),
);

describe("a family builds a sound model", (): void => {
  test.each(FAMILIES)("%s", (_name: string, family: IArchetypeFamily): void => {
    assert.deepEqual(inspectArchetypeFamilyDefault(family, 1), []);
  });
});

describe("a family hands every stated size to its draw", (): void => {
  test.each(FAMILIES)("%s", (name: string, family: IArchetypeFamily): void => {
    const kinds = FAMILIES.filter(([other]) => other !== name && other.split("/")[0] === name.split("/")[0]);
    assert.deepEqual(inspectArchetypeFamilySizes(family, kinds.map(([, kind]) => kind)), []);
  });
});
