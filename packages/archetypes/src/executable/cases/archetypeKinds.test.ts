import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IArchetypeFamily } from "./internal/IArchetypeFamily";
import { listArchetypeFamilies } from "./internal/listArchetypeFamilies";

// The sweep names each kind of a family `<export>/<kind>`.
const KINDS = new Map<string, [string, IArchetypeFamily][]>();
for (const [name, family] of Object.entries(listArchetypeFamilies())) {
  const [owner, kind] = name.split("/");
  if (kind === undefined) continue;
  KINDS.set(owner!, [...(KINDS.get(owner!) ?? []), [kind, family]]);
}

/**
 * A dimension that only another kind of a family has is not one the chosen kind
 * can take, so fixing it is refused rather than ignored.
 */
describe("a family refuses a dimension that only another of its kinds has", (): void => {
  test.each([...KINDS])("%s", (_owner: string, kinds): void => {
    const findings: string[] = [];
    for (const [kind, family] of kinds) {
      // A kind's own dimension may take its band from the read model, as a
      // walker's height does; the drawn model then states it.
      const own = family.create({}, 1);
      for (const [other, { BANDS }] of kinds)
        for (const [dimension, band] of Object.entries(BANDS)) {
          if (dimension in family.BANDS) continue;
          if (own.success && dimension in own.value.dimensions) continue;
          if (family.create({ [dimension]: band.minimum }, 1).success)
            findings.push(`${kind} takes the ${other}'s ${dimension}`);
        }
    }
    assert.deepEqual([...new Set(findings)], []);
  });
});
