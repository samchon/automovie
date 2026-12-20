import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieLowerFilmSoundEvents,
  IAutoMovieProductionSoundEvent,
  IAutoMovieShotDisplay,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createSoundPropagationTestInputs } from "../test/engine/audio/createSoundPropagationTestInputs";
import { boxModel } from "../test/engine/boxModel";
import { lowerFilmSoundEvents } from "./lowerFilmSoundEvents";

function impact(
  id: string,
  shotSecond: number,
  velocity: IAutoMovieVector3 | null,
  target: string = "actor",
): IAutoMovieShotDisplay["interactions"][number] {
  return {
    shotSecond,
    interaction: {
      id,
      kind: "contact",
      source: "collisionSolver",
      filmSecond: 10 + shotSecond,
      occurrence: null,
      actor: null,
      target,
      object: "ball",
      actionIndex: null,
      reaction: null,
      point: null,
      velocity,
      exit: null,
      normal: null,
      impulse: null,
      force: null,
    },
  };
}

function play(
  interactions: IAutoMovieShotDisplay["interactions"],
): readonly IAutoMovieProductionSoundEvent[] {
  const fixture: ReturnType<typeof createSoundPropagationTestInputs> =
    createSoundPropagationTestInputs();
  const base: IAutoMovieCompiledShotSource = fixture.minimalCompiled();
  const shot: IAutoMovieLowerFilmSoundEvents.IShot = {
    compiled: {
      ...base,
      shot: { ...base.shot, interactions },
      models: [{ ...boxModel({ id: "actor-model" }), acoustic: "wood" }],
      eventSamples: [{ id: "hit", time: 0.5 }],
    },
    contract: fixture.minimalContract(),
  };
  shot.contract.events[0]!.window = { from: 0.375, to: 0.625 };
  const result: ReturnType<typeof lowerFilmSoundEvents> = lowerFilmSoundEvents({
    ...fixture.minimalFilm(shot),
    fps: 24,
    totalFrames: 36,
    entries: [
      { entry: 0, shot: "shot", start: 0, played: 1, offset: 0 },
      { entry: 1, shot: "shot", start: 1, played: 0.5, offset: 0, playbackRate: 2 },
    ],
  });
  assert.ok(result.success);
  return result.value.events;
}

test("matches physical contacts in shot seconds across two plays", (): void => {
  const velocity: IAutoMovieVector3 = { x: 3, y: 4, z: 0 };
  const events: readonly IAutoMovieProductionSoundEvent[] = play([
    impact("early", 0.25, { x: 8, y: 0, z: 0 }),
    impact("unobserved", 0.5, null),
    impact("unrelated", 0.5, velocity, "other"),
    impact("still", 0.625, { x: 0, y: 0, z: 0 }),
  ]);
  assert.deepEqual(
    events.map((event: IAutoMovieProductionSoundEvent): number => event.frame),
    [12, 30],
  );
  for (const event of events) {
    assert.ok(event.contact);
    assert.equal(event.contact.impactSpeed, 0);
    assert.equal(event.contact.participants[0]?.material, "wood");
    assert.equal(event.distanceMeters, 4);
  }
});

test("keeps the first measured strike on an equal-distance tie", (): void => {
  const events: readonly IAutoMovieProductionSoundEvent[] = play([
    impact("first", 0.375, { x: 3, y: 4, z: 0 }),
    impact("last", 0.625, { x: 0, y: 0, z: 0 }),
  ]);
  assert.equal(events.length, 2);
  for (const event of events) assert.equal(event.contact?.impactSpeed, 5);
});
