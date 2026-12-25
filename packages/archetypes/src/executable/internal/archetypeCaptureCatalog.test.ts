import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../cases/internal/archetypeFamilyCompiler";
import { archetypeCaptureBreakage } from "./archetypeCaptureBreakage";
import { archetypeCaptureCatalog } from "./archetypeCaptureCatalog";

test("a case is drawn in the state it poses, and a family at rest", (): void => {
  const catalog = archetypeCaptureCatalog();
  for (const [name, posed] of [
    ["seat-office-swivel", true],
    ["seat-office-rest", false],
    ["AutoMovieArchetypeDoor-lever", false],
  ] as const) {
    const { members, faults } = catalog[name]!(archetypeFamilyCompiler.model);
    assert.deepEqual(faults, [], name);
    assert.deepEqual(
      members.map((member) => [member.name, member.pose !== undefined]),
      [[name, posed]],
    );
  }
});

test.each(Object.entries(archetypeCaptureBreakage()))(
  "%s stands beside its pieces",
  (_name, create): void => {
    const { members, faults } = create(archetypeFamilyCompiler.model);
    assert.deepEqual(faults, []);
    assert.equal(members[0]!.name, "intact");
    assert.ok(members.some(({ name }) => name.startsWith("fragment-")));
  },
);
