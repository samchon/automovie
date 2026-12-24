import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireSceneResult } from "../../checks/requireSceneResult";
import { GALLERY_GAITS } from "../data/GALLERY_GAITS";
import { SceneBuild } from "../../scenes/data/SceneBuild";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundPerformance } from "./PlaygroundPerformance";

/** The film second the ridden horse sets off. */
const DEPART: number = 1;

test("a performance answers authored cues and an animal's gait changes, and refuses an unknown track", (): void => {
  const composition: IPlaygroundComposition = {
    version: 3,
    seed: "cues",
    performers: [
      {
        subject: "watcher",
        body: "m1",
        x: -3,
        z: 0,
        yaw: 0,
        proficiency: "trained",
        actions: [{ name: "stand", params: { hold: 8 }, anchor: "watch" }],
      } as IPlaygroundComposition.IPerformer,
    ],
    mutuals: [],
    objects: [
      {
        ...SceneBuild.stock("h0", "saddledHorse", 0, 0),
        gait: GALLERY_GAITS.equine,
        trajectory: {
          at: DEPART,
          legs: [
            { kind: "straight", length: 8 },
            { kind: "straight", length: 12 },
          ],
          cruise: 3.4,
          speeds: [1.6, 3.4],
          acceleration: 1.2,
          deceleration: 1.2,
          startFromStanding: true,
        },
      } as IPlaygroundComposition.IObject,
    ],
    cues: { stage: [{ name: "charge", seconds: 6 }] },
  };
  const compiler = new AutoMovieCompiler();
  try {
    const built = requireSceneResult(
      PlaygroundPerformance.prepare(composition, undefined, undefined, false, undefined, compiler),
    );
    assert.equal(
      requireSceneResult(
        compiler.motion.query.instant(built.performance, { type: "cue", track: "stage", event: "charge", index: 0 }),
      ),
      6,
      "an authored track's instant resolves at its second",
    );
    assert.ok(
      requireSceneResult(
        compiler.motion.query.instant(built.performance, { type: "cue", track: "h0:gaits", event: "gait:walk-trot", index: 0 }),
      ) > DEPART,
      "the ridden horse's own gait change resolves on its gaits track after it sets off",
    );
    const absent = compiler.motion.query.instant(
      built.performance,
      { type: "cue", track: "missing", event: "charge", index: 0 },
    );
    assert.ok(!absent.success && absent.value === null);
    assert.ok(absent.errors.length > 0);

    const horse = composition.objects![0]!;
    const waiting = PlaygroundPerformance.prepare({
      ...composition,
      objects: [{
        ...horse,
        trajectory: { ...horse.trajectory!, at: [{ of: "watch", event: "unplayed" }] },
      }],
    }, undefined, undefined, false, undefined, compiler);
    assert.ok(!waiting.success && waiting.value !== null);
    assert.ok(waiting.errors.length > 0);
    assert.equal(waiting.value.performance.interval.end, 8);
  } finally {
    compiler.close();
  }
});
