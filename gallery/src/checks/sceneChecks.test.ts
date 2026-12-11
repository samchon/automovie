import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { BakedTake } from "../baked/BakedTake";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SCENES } from "../scenes/SCENES";
import { SCENE_FPS } from "../scenes/SCENE_FPS";
import { SceneTrack } from "../scenes/SceneTrack";
import type { IScene } from "../scenes/structures/IScene";
import { TakeCompute } from "../takes/package/TakeCompute";
import type { ITake } from "../takes/structures/ITake";
import { checkSceneTakes } from "./checkSceneTakes";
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

/** Reject a validly encoded multi-frame track that holds an authored motion still. */
test("the scene verdict rejects a baked aircraft that never moves", (): void => {
  const [job] = checkSceneTakes.list(["entity-aircraft-climb"]);
  assert.ok(job);
  const composition = checkSceneTakes.compose(job);
  const take = TakeCompute.take(composition, SCENE_FPS);
  assert.ok("track" in take);
  const admit = checkSceneTakes.prepareAdmission(composition, take, undefined);
  const first = admit(job);
  const second = admit(job);
  assert.ok(first.success && second.success);
  assert.equal(
    first.played.baked,
    second.played.baked,
    "scene readings share the same decoded take",
  );
  assert.equal(sceneChecks.judge(job, first), null);

  const values = take.track.values.slice();
  const { width } = SceneTrack.prepare(take.track);
  const initial = values.slice(0, width);
  for (let frame = 1; frame < take.track.frames; ++frame)
    values.set(initial, frame * width);
  const frozen = { ...take, track: { ...take.track, values } };
  const verdict = checkVerdict(job, composition, frozen);
  assert.match(verdict ?? "", /holds its initial pose throughout the take/);
});

/** Reject a baked take that lost an authored surface, even when it still decodes. */
test("the scene verdict rejects a missing baked water or cloth surface", (): void => {
  for (const { id, surface, reason } of [
    {
      id: "entity-ocean",
      surface: "water",
      reason: /water sheet is displayed/,
    },
    {
      id: "entity-cloth-capsule",
      surface: "cloth",
      reason: /cloth panel is displayed/,
    },
  ] as const) {
    const [job] = checkSceneTakes.list([id]);
    assert.ok(job, `${id} publishes a take`);
    const composition = checkSceneTakes.compose(job);
    const take = TakeCompute.take(composition, SCENE_FPS);
    assert.ok("track" in take, `${id} should play`);
    assert.ok(take[surface], `${id} produces its ${surface}`);
    assert.equal(checkVerdict(job, composition, take), null);

    const missing = { ...take };
    delete missing[surface];
    const bytes = BakedTake.encode(missing);
    const verdict = checkVerdict(job, composition, missing, bytes);
    assert.match(verdict ?? "", reason, id);
    const lostInBake = checkVerdict(job, composition, take, bytes);
    assert.match(lostInBake ?? "", new RegExp(`the baked ${surface} differs`), id);
  }
});

/** Read the named scene's verdict on its sampled data and baked bytes. */
function checkVerdict(
  job: checkSceneTakes.ITakeJob,
  composition: IPlaygroundComposition,
  take: ITake,
  bytes?: Uint8Array,
): string | null {
  return sceneChecks.judge(
    job,
    checkSceneTakes.prepareAdmission(composition, take, undefined, bytes)(job),
  );
}
