import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { EQUINE_GAIT_TABLE } from "./EQUINE_GAIT_TABLE";
import { AutoMovieArchetypeEquineGaitedProfile } from "../../animals/AutoMovieArchetypeEquineGaitedProfile";
import { tableEquineGaitedProfileArchetype } from "./tableEquineGaitedProfileArchetype";

describe("tableEquineGaitedProfileArchetype", (): void => {
  const base = EQUINE_GAIT_TABLE;

  test("adds each breed's own gait to the horse's table and lists it as explicit, keeping every horse gait", (): void => {
    const added = new Set<string>();
    for (const breed of AutoMovieArchetypeEquineGaitedProfile.BREEDS) {
      const table = tableEquineGaitedProfileArchetype(breed);
      const extra: string[] = Object.keys(table.gaits).filter((gait: string): boolean => !(gait in base.gaits));
      const explicit: readonly string[] = table.explicit ?? [];
      const name: string | undefined = explicit[explicit.length - 1];
      assert.ok(name !== undefined, breed);
      assert.deepEqual(explicit.slice(0, -1), base.explicit ?? [], breed);
      for (const gait of Object.keys(base.gaits)) assert.ok(gait in table.gaits, `${breed} keeps ${gait}`);
      assert.ok(extra.length <= 1 && (extra.length === 0 || extra[0] === name), breed);
      assert.equal(table.order, base.order, breed);
      added.add(name);
    }
    assert.ok(added.size >= 2, "the breeds do not all share one gait");
  });

  test("leaves the horse's own table untouched", (): void => {
    const before: string = JSON.stringify(base);
    for (const breed of AutoMovieArchetypeEquineGaitedProfile.BREEDS) tableEquineGaitedProfileArchetype(breed);
    assert.equal(JSON.stringify(base), before);
  });
});
