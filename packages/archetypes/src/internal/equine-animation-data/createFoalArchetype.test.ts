import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFoal } from "../../animals/AutoMovieArchetypeFoal";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { createFoalArchetype } from "./createFoalArchetype";
import { growthFoalArchetype } from "./growthFoalArchetype";

/** The drawn withers height of a foal, which every foal records. */
function withersHeight(params: AutoMovieArchetypeFoal.IParams, seed: number): number {
  const height: number | undefined = createFoalArchetype(params, seed).dimensions.withersHeight;
  assert.ok(height !== undefined, "withers height");
  return height;
}

describe("createFoalArchetype", (): void => {
  test("stands a newborn at its growth's share of the mature height", (): void => {
    assert.ok(Math.abs(withersHeight({}, 3) - AutoMovieArchetypeFoal.MATURE * growthFoalArchetype(0).withers) <= 1e-12);
  });

  test("grows with age toward a declared mature height", (): void => {
    const age: number = AutoMovieArchetypeFoal.WEANING / 2;
    const height: number = withersHeight({ age, mature: 1.5 }, 3);
    assert.ok(Math.abs(height - 1.5 * growthFoalArchetype(age).withers) <= 1e-12);
    assert.ok(height > withersHeight({ mature: 1.5 }, 3));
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
