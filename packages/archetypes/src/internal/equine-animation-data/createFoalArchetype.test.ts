import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFoal } from "../../animals/AutoMovieArchetypeFoal";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { createFoalArchetype } from "./createFoalArchetype";
import { growthFoalArchetype } from "./growthFoalArchetype";

describe("createFoalArchetype", (): void => {
  test("stands a newborn at its growth's share of the mature height", (): void => {
    const foal = createFoalArchetype({}, 3);
    assert.ok(Math.abs(foal.dimensions.withersHeight - AutoMovieArchetypeFoal.MATURE * growthFoalArchetype(0).withers) <= 1e-12);
  });

  test("grows with age toward a declared mature height", (): void => {
    const age: number = AutoMovieArchetypeFoal.WEANING / 2;
    const foal = createFoalArchetype({ age, mature: 1.5 }, 3);
    assert.ok(Math.abs(foal.dimensions.withersHeight - 1.5 * growthFoalArchetype(age).withers) <= 1e-12);
    assert.ok(foal.dimensions.withersHeight > createFoalArchetype({ mature: 1.5 }, 3).dimensions.withersHeight);
  });

  test("builds the same foal from the same parameters and seed", (): void => {
    assert.equal(JSON.stringify(createFoalArchetype({ age: 30, id: "colt" }, 7)), JSON.stringify(createFoalArchetype({ age: 30, id: "colt" }, 7)));
    assert.equal(createFoalArchetype({ id: "colt" }, 7).id, "colt");
  });

  test("refuses an age outside birth to weaning", (): void => {
    for (const age of [-1, AutoMovieArchetypeFoal.WEANING + 1])
      assert.throws((): unknown => createFoalArchetype({ age }), AutoMovieArchetypeRefusal, `age ${age}`);
  });
});
