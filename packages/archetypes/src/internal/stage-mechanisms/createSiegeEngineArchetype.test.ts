import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { createSiegeEngineArchetype } from "./createSiegeEngineArchetype";

test("lets the arm rise past level as far as it was cocked beyond its quarter-turn rest, energy kept", (): void => {
  for (const kind of ["trebuchet", "mangonel"] satisfies ("trebuchet" | "mangonel")[])
    for (const seed of [0, 6]) {
      const engine = createSiegeEngineArchetype({ kind }, seed);
      const { reach, cocked } = engine.dimensions;
      assert.ok(reach !== undefined && cocked !== undefined, kind);
      assert.equal(reach, 180 + cocked);
    }
});

test("weighs the engine at its drawn mass", (): void => {
  for (const kind of ["trebuchet", "mangonel"] satisfies ("trebuchet" | "mangonel")[]) {
    const engine = createSiegeEngineArchetype({ kind }, 2);
    const mass: number | undefined = engine.dimensions.mass;
    assert.ok(mass !== undefined, kind);
    const sum: number = Object.values(engine.masses).reduce((total: number, part: number): number => total + part, 0);
    assert.ok(Math.abs(sum - mass) <= 1e-9 * mass, kind);
  }
});

test("refuses an arm far outside its band and draws the same engine for the same seed", (): void => {
  assert.throws((): unknown => createSiegeEngineArchetype({ kind: "mangonel", armLength: 1000 }), AutoMovieArchetypeRefusal);
  assert.deepEqual(createSiegeEngineArchetype({ kind: "trebuchet" }, 4).parts, createSiegeEngineArchetype({ kind: "trebuchet" }, 4).parts);
});
