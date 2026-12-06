import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
});
