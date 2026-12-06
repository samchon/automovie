import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import { createQuadrupedArchetype } from "./createQuadrupedArchetype";

describe("createQuadrupedArchetype", (): void => {
  test("builds each kind as that kind, with its own options and the same model for the same seed", (): void => {
    const kinds: readonly AutoMovieArchetypeQuadruped.IParams[] = [
      { kind: "horse" },
      { kind: "pony", breed: "shetland" },
      { kind: "donkey", id: "donkey" },
      { kind: "mule", sex: "male" },
      { kind: "dog", mass: 25 },
      { kind: "cat" },
      { kind: "ox", mass: 420 },
      { kind: "camel", mass: 500 },
      { kind: "deer" },
    ];
    for (const params of kinds) {
      const animal = createQuadrupedArchetype(params, 43);
      assert.equal(animal.archetype, params.kind);
      const again = createQuadrupedArchetype(params, 43);
      assert.deepEqual(again.dimensions, animal.dimensions, params.kind);
      assert.deepEqual(
        again.parts.map((part) => part.id),
        animal.parts.map((part) => part.id),
        params.kind,
      );
    }
    assert.equal(createQuadrupedArchetype({ kind: "donkey", id: "donkey" }, 43).id, "donkey");
  });
});
