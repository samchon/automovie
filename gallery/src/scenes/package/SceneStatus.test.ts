import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { MotionInventory } from "../../motions/package/MotionInventory";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SCENES } from "../SCENES";
import type { IScene } from "../structures/IScene";
import { SceneStatus } from "./SceneStatus";

describe("SceneStatus.lacks", () => {
  /**
   * Every scene record composes only what the packages export.
   *
   * A take changes only a scene's seed, bodies and skill, so a record whose
   * composition resolves resolves in every take. A change that removes a
   * template, mutual or archetype a record still names fails here, naming each
   * record and each missing piece, instead of leaving the bake to find it.
   */
  test("finds nothing missing in any scene record", () => {
    const offenders: string[] = SCENES.flatMap((scene: IScene): string[] => {
      if (scene.composition === null) return [];
      const missing: string[] = SceneStatus.lacks(scene.composition);
      return missing.length === 0 ? [] : [`${scene.id}: ${missing.join("; ")}`];
    });
    assert.deepEqual(offenders, []);
  });

  /**
   * A template nested under another action's `over`, a mutual and an
   * archetype producer the packages do not export are each reported once,
   * beside an exported template that is not.
   */
  test("names each missing template, mutual and archetype once", () => {
    const exported: string = MotionInventory.templates.keys().next().value!;
    const composition: IPlaygroundComposition = {
      version: 2,
      seed: "lacks",
      performers: [
        {
          subject: "ada",
          body: "adult",
          x: 0,
          z: 0,
          yaw: 0,
          proficiency: "trained",
          actions: [
            {
              name: exported,
              params: {},
              over: [{ name: "removedTemplate", params: {} }],
            },
            { name: "removedTemplate", params: {} },
          ],
        },
      ],
      mutuals: [{ name: "removedMutual", cast: {}, params: {} }],
      objects: [
        { subject: "thing", producer: "createRemovedThing", x: 1, z: 0, yaw: 0 },
      ],
    };
    const missing: string[] = SceneStatus.lacks(composition);
    assert.equal(missing.length, 3, missing.join("; "));
    for (const name of ["removedTemplate", "removedMutual", "createRemovedThing"])
      assert.equal(
        missing.filter((line: string): boolean => line.includes(name)).length,
        1,
        `${name} in ${missing.join("; ")}`,
      );
    assert.ok(
      missing.every((line: string): boolean => !line.includes(`"${exported}"`)),
    );
  });
});
