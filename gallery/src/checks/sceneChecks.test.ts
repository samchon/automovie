import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SCENES } from "../scenes/SCENES";
import type { IScene } from "../scenes/structures/IScene";
import { checkSceneTakes } from "./checkSceneTakes";
import { sceneChecks } from "./sceneChecks";

describe("sceneChecks.PLAYED", () => {
  /**
   * `scenes` plays every take of every composed scene, so no take a page
   * computes on demand is first played by a visitor.
   *
   * A composed scene is either played, every take, or marked `refusedUntil`
   * and set aside by `MARKED`, never both and never neither. The takes `scenes`
   * lists for the played scenes are every published take of each.
   */
  test("plays every take of every composed scene", () => {
    const played: Set<string> = new Set(sceneChecks.PLAYED);
    const marked: Set<string> = new Set(sceneChecks.MARKED);
    const wrong: string[] = [];
    let expected: number = 0;
    for (const scene of SCENES) {
      if (scene.composition === null) continue;
      const inPlayed: boolean = played.has(scene.id);
      const inMarked: boolean = marked.has(scene.id);
      if (inPlayed === inMarked)
        wrong.push(`${scene.id}: played ${inPlayed}, marked ${inMarked}`);
      if (inPlayed) expected += scene.takes.length;
    }
    assert.deepEqual(wrong, []);
    const listed: checkSceneTakes.ITakeJob[] = checkSceneTakes.list(
      sceneChecks.PLAYED,
    );
    assert.equal(listed.length, expected);
    for (const id of played)
      assert.ok(
        SCENES.some(
          (scene: IScene): boolean =>
            scene.id === id && scene.composition !== null,
        ),
        `${id} is a composed scene`,
      );
  });
});
