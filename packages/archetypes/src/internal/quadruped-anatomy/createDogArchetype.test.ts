import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance } from "@automovie/interface";

import { createDogArchetype } from "./createDogArchetype";

const COLLAR = { width: 0.02, thickness: 0.003, leadLength: 0.6, leadRadius: 0.004 } as const;

function ids(contacts: readonly IAutoMovieAffordance[]): string[] {
  return contacts.map((contact: IAutoMovieAffordance): string => contact.id);
}

describe("createDogArchetype", (): void => {
  test("adds the collar's 32 convex cells beside the barrel's two and leads with the lead contact", (): void => {
    const dog = createDogArchetype({ mass: 22, cohort: "pet", collar: COLLAR }, 43);
    assert.ok(dog.convexCells.has("trunk"));
    assert.ok(dog.convexCells.has("hindquarters"));
    assert.equal(dog.convexCells.size, 2 + 32);
    assert.equal(dog.affordances[0]?.id, "lead");
  });

  test("keeps a bare dog to its barrel cells without a lead", (): void => {
    const dog = createDogArchetype({ mass: 22, cohort: "pet" }, 43);
    assert.deepEqual([...dog.convexCells.keys()].sort(), ["hindquarters", "trunk"]);
    assert.ok(!ids(dog.affordances).includes("lead"));
  });

  test("refuses a nonpositive mass and each nonpositive collar dimension on its field", (): void => {
    assert.throws((): unknown => createDogArchetype({ mass: 0 }), { name: "AutoMovieArchetypeRefusal", axis: "mass" });
    for (const key of ["width", "thickness", "leadLength", "leadRadius"] satisfies (keyof typeof COLLAR)[])
      assert.throws((): unknown => createDogArchetype({ mass: 22, collar: { ...COLLAR, [key]: 0 } }), { name: "AutoMovieArchetypeRefusal", axis: `collar.${key}` }, key);
  });
});
