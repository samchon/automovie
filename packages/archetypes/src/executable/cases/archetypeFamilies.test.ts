import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";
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

test("a stated size moves the body of its own family", (): void => {
  const across = (length: number): number => {
    const step = AutoMovieArchetypeKerb.create({ kind: "step", length, mass: 60 });
    return archetypeExtent(prepareArchetype(step, { tables: ["extent"], sites: [] }).reader, "x").size;
  };
  assert.deepEqual([across(1), across(2)], [1, 2]);
});
