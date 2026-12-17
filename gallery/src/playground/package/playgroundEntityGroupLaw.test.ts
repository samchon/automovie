import { assert, test } from "vitest";

import { SCENES_ENTITY } from "../../scenes/data/SCENES_ENTITY";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import type { IPlaygroundEntityGroupLaw } from "../structures/IPlaygroundEntityGroupLaw";
import { playgroundEntityGroupLaw } from "./playgroundEntityGroupLaw";
import type { playgroundEntityLaw } from "./playgroundEntityLaw";

test("nested drafting matches an independently walked leader and a direct tow on straight and turning courses", (): void => {
  for (const id of ["entity-ox-cart", "entity-horse-cart"]) {
    const scene: IPlaygroundComposition | null | undefined = SCENES_ENTITY.find((row) => row.id === id)?.composition;
    const law: IPlaygroundEntityGroupLaw | undefined = scene?.entityMotion?.groups?.[0];
    if (!scene?.objects || (law?.name !== "AutoMovieMotionAnimalDraft.prepare" && law?.name !== "AutoMovieMotionVehicle.tow"))
      throw new Error(`Missing draft study ${id}`);
    const models: SceneArchetype.Model[] = law.subjects.map((subject: string): SceneArchetype.Model =>
      SceneArchetype.model(scene.objects!.find((object) => object.subject === subject)!));
    const compiled: ReturnType<typeof playgroundEntityGroupLaw> = playgroundEntityGroupLaw(
      { ...law, name: "AutoMovieMotionAnimalDraft.prepare" }, models,
    );
    const direct: ReturnType<typeof playgroundEntityGroupLaw> = playgroundEntityGroupLaw(
      { ...law, name: "AutoMovieMotionVehicle.tow" }, models,
    );
    if (!compiled.success || !direct.success)
      throw new Error(JSON.stringify([compiled.success ? [] : compiled.errors, direct.success ? [] : direct.errors]));
    assert.deepEqual(compiled.warnings, direct.warnings);
    assert.equal(compiled.value.length, 2);
    for (const [index, plan] of compiled.value.entries()) {
      const reference: playgroundEntityLaw.IPlan = direct.value[index]!;
      // Both paths consume identical authored seconds and the same native plan
      // laws. Any rounding change to their published instants is observable.
      assert.deepEqual([plan.start, plan.end, plan.instants], [reference.start, reference.end, reference.instants]);
      for (const time of [reference.end, reference.start, reference.end / 2, reference.start])
        assert.deepEqual(plan.at(time), reference.at(time));
    }
  }
});
