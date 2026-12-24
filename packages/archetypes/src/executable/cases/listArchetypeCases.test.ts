import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeCaptureCatalog } from "../internal/archetypeCaptureCatalog";
import type { ArchetypeCaptureSubjectFactory } from "../internal/capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureMember } from "../internal/capture-subjects/IArchetypeCaptureMember";
import type { IArchetypeCase } from "./IArchetypeCase";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { checkArchetypeCase } from "./internal/checkArchetypeCase";
import { inspectArchetypeModel } from "./internal/inspectArchetypeModel";
import { listArchetypeCases } from "./listArchetypeCases";

// Run one case with `-t "<its name>"`.
describe("a case keeps its promises", (): void => {
  test.each(Object.entries(listArchetypeCases()))(
    "%s",
    (_name: string, one: IArchetypeCase): void => {
      assert.deepEqual(checkArchetypeCase(one), []);
    },
  );
});

describe("every model of a capture subject is sound", (): void => {
  test.each(Object.entries(archetypeCaptureCatalog()))(
    "%s",
    (_name: string, create: ArchetypeCaptureSubjectFactory): void => {
      const { members, faults } = create(archetypeFamilyCompiler.model);
      assert.deepEqual(faults, []);
      assert.deepEqual(
        members.flatMap(
          ({ name, publication }: IArchetypeCaptureMember): string[] =>
            publication === undefined
              ? []
              : inspectArchetypeModel(archetypeFamilyCompiler, publication).map(
                  (finding: string): string => `${name}: ${finding}`,
                ),
        ),
        [],
      );
    },
  );
});
