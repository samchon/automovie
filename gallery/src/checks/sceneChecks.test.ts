import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SCENES } from "../scenes/SCENES";
import type { IScene } from "../scenes/structures/IScene";
import { sceneChecks } from "./sceneChecks";

describe("sceneChecks.CHECKS", () => {
  /**
   * Each named check's reading names a scene with a composition and a take
   * that scene publishes.
   *
   * `scenes` plays every take of a scene that is not set aside and fails a
   * reading no job plays, but only once the bake and its export have run. A
   * reading of a renamed scene, a scene left without a composition, or a take
   * past the scene's last fails here, naming the check, scene and take.
   */
  test("reads only takes a composed scene publishes", () => {
    const offenders: string[] = [];
    let readings: number = 0;
    for (const { name, readers } of sceneChecks.CHECKS)
      for (const { scene, takes } of readers) {
        if (takes.length === 0) offenders.push(`${name}: ${scene} names no take`);
        const found: IScene | undefined = SCENES.find(
          (candidate: IScene): boolean => candidate.id === scene,
        );
        for (const index of takes) {
          ++readings;
          if (found === undefined || found.composition === null)
            offenders.push(`${name}: ${scene} has no composition`);
          else if (!Number.isInteger(index) || index < 0 || index >= found.takes.length)
            offenders.push(
              `${name}: ${scene} take ${index} outside its ${found.takes.length} takes`,
            );
        }
      }
    assert.notEqual(readings, 0, "the named checks read some take");
    assert.deepEqual(offenders, []);
  });
});
