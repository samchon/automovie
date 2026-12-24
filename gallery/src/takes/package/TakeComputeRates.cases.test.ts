import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { BakedTake } from "../../baked/BakedTake";
import { compareTakeRates } from "../../checks/compareTakeRates";
import { countPreparationWork } from "../../checks/countPreparationWork";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SCENE_FPS } from "../../scenes/SCENE_FPS";
import { SCENE_BREAKAWAY } from "../../scenes/data/SCENE_BREAKAWAY";
import { SCENES_ENTITY } from "../../scenes/data/SCENES_ENTITY";
import { FILM_FPS } from "../FILM_FPS";
import type { ITake } from "../structures/ITake";
import { TakeCompute } from "./TakeCompute";

const PAIR: IPlaygroundComposition = {
  version: 3, seed: "rates", mutuals: [],
  performers: [0, 1].map((x: number) => ({
    subject: "actor" + x, x, z: 0, yaw: 30 * x, body: "m1", proficiency: "trained" as const,
    actions: [{ name: "stand", params: { hold: 0.43 } }],
  })),
};

function played(take: ReturnType<TakeCompute.IPrepared["record"]> | undefined): ITake {
  assert(take !== undefined, "no take");
  assert("track" in take, "track" in take ? "" : take.message);
  return take;
}

test("every rate of one preparation equals a fresh take, in any order, with no preparation while sampling", (): void => {
  const fresh: Map<number, Uint8Array> = new Map([FILM_FPS, SCENE_FPS, 10].map(
    (fps: number): [number, Uint8Array] => [fps, BakedTake.encode(played(TakeCompute.take(PAIR, fps)))],
  ));
  // Order the rates late first, reversed, repeated and interleaved.
  for (const order of [[SCENE_FPS, FILM_FPS], [FILM_FPS, 10, SCENE_FPS, FILM_FPS], [10, 10, SCENE_FPS]]) {
    const tracker = countPreparationWork.createObserver();
    const compiler = new AutoMovieCompiler({ observe: tracker.observe });
    try {
      const prepared: TakeCompute.IPrepared = TakeCompute.prepare(PAIR, undefined, undefined, undefined, undefined, compiler);
      const [first, ...rest] = order;
      assert.deepEqual(BakedTake.encode(played(prepared.record(first!))), fresh.get(first!), `${order}: ${first}`);
      for (const fps of rest) {
        tracker.reset();
        const recorded = prepared.record(fps);
        assert.deepEqual([tracker.counts.phases, tracker.counts.actions], [{}, 0], `${order}: ${fps} prepared again`);
        assert.deepEqual(BakedTake.encode(played(recorded)), fresh.get(fps), `${order}: ${fps}`);
      }
    } finally {
      compiler.close();
    }
  }
  // The counter sees a fresh preparation, so zero above is not vacuous.
  const preparing = countPreparationWork((compiler) =>
    TakeCompute.take(PAIR, SCENE_FPS, undefined, undefined, undefined, undefined, compiler));
  assert(preparing.actions >= 2, `a fresh take placed ${preparing.actions} actions`);
  const stopped = countPreparationWork((compiler) =>
    TakeCompute.take(PAIR, SCENE_FPS, undefined, undefined, undefined, undefined, compiler), { actions: 0 });
  assert.equal(stopped.exceeded, "actions 1 > 0");
});

test("the scene rate of a film take matches it at every shared second through a fractional end", (): void => {
  const prepared: TakeCompute.IPrepared = TakeCompute.prepare(PAIR);
  const film: ITake = played(prepared.record(FILM_FPS));
  const scene: ITake = played(prepared.record(SCENE_FPS));
  assert.notEqual(Math.round(scene.duration * SCENE_FPS), scene.duration * SCENE_FPS, "the end falls between scene frames");
  assert.deepEqual(compareTakeRates(film, scene), { compared: scene.track.frames, mismatches: 0 });
  const values: ITake["track"]["values"] = scene.track.values.slice();
  const width: number = values.length / scene.track.frames;
  values[(scene.track.frames - 1) * width + 1]! += 1;
  const moved: ITake = { ...scene, track: { ...scene.track, values } };
  assert.deepEqual(compareTakeRates(film, moved), {
    compared: scene.track.frames, mismatches: 1,
    first: { channel: "track", frame: scene.track.frames - 1, seconds: scene.duration },
  });
  const offGrid: compareTakeRates.IComparison = compareTakeRates(film, played(prepared.record(10)));
  assert.equal(offGrid.first?.channel, "clock");
  assert(offGrid.compared > 0 && offGrid.mismatches > 0);
  assert.equal(compareTakeRates(film, { ...scene, duration: scene.duration + 1 }).first?.channel, "duration");
});

test("an entity study records each rate from one preparation", (): void => {
  const composition: IPlaygroundComposition = SCENE_BREAKAWAY.composition!;
  const tracker = countPreparationWork.createObserver();
  const compiler = new AutoMovieCompiler({ observe: tracker.observe });
  let film: ITake;
  let scene: ITake;
  try {
    const prepared: TakeCompute.IPrepared = TakeCompute.prepare(composition, undefined, undefined, undefined, undefined, compiler);
    film = played(prepared.record(FILM_FPS));
    tracker.reset();
    scene = played(prepared.record(SCENE_FPS));
    assert.deepEqual([tracker.counts.phases, tracker.counts.actions], [{}, 0]);
  } finally {
    compiler.close();
  }
  assert.deepEqual(BakedTake.encode(scene), BakedTake.encode(played(TakeCompute.take(composition, SCENE_FPS))));
  assert.deepEqual(BakedTake.encode(film), BakedTake.encode(played(TakeCompute.take(composition, FILM_FPS))));
  assert.deepEqual(compareTakeRates(film, scene), { compared: scene.track.frames, mismatches: 0 });
});

/** Wave geometry varies by second while a spray repeats one resting surface. */
test("water and spray match at every shared second, and a changed or missing sample fails", (): void => {
  const record = (id: string): [ITake, ITake] => {
    const composition = SCENES_ENTITY.find((scene) => scene.id === id)?.composition;
    assert(composition, id);
    const prepared: TakeCompute.IPrepared = TakeCompute.prepare(composition);
    return [played(prepared.record(FILM_FPS)), played(prepared.record(SCENE_FPS))];
  };
  const [film, scene] = record("entity-ocean");
  assert.deepEqual(compareTakeRates(film, scene), { compared: scene.track.frames, mismatches: 0 });
  const [water] = scene.water!;
  assert(water);
  const withSurfaces = (surfaces: ITake.IWater["surfaces"]): ITake => ({ ...scene, water: [{ ...water, surfaces }] });
  const last: number = water.surfaces.length - 1;
  const edited = (change: (surface: ITake.IWater["surfaces"][number]) => ITake.IWater["surfaces"][number]): ITake =>
    withSurfaces(water.surfaces.map((surface, frame) => frame === last ? change(surface) : surface));
  const channel: string = "water:" + water.subject;
  for (const broken of [
    edited(({ mesh, ...surface }) => ({
      ...surface, mesh: { ...mesh, positions: mesh.positions.map((value, k) => k === 1 ? value + 1e-12 : value) },
    })),
    edited((surface) => ({ ...surface, step: surface.step + 1 })),
  ]) assert.deepEqual(compareTakeRates(film, broken), {
    compared: scene.track.frames, mismatches: 1, first: { channel, frame: last, seconds: scene.duration },
  });
  assert.equal(compareTakeRates(film, withSurfaces(water.surfaces.slice(0, -1))).first?.channel, channel);

  const [filmSpray, sceneSpray] = record("entity-water-spray");
  assert.deepEqual(compareTakeRates(filmSpray, sceneSpray), { compared: sceneSpray.track.frames, mismatches: 0 });
  const [fountain] = sceneSpray.water!;
  assert(fountain?.spray);
  const spray: ITake.IWater["spray"] = fountain.spray.map((sample, frame) =>
    frame === last && sample !== null ? { ...sample, time: sample.time + 1 } : sample);
  assert.equal(
    compareTakeRates(filmSpray, { ...sceneSpray, water: [{ ...fountain, spray }] }).first?.channel,
    "spray:" + fountain.subject,
  );
});

test("a cast without one known body has nothing to draw, says why and skips second-rate preparation work", (): void => {
  const broken: IPlaygroundComposition = {
    ...PAIR,
    performers: [{ ...PAIR.performers[0]!, body: "missing-body" }],
  };
  const tracker = countPreparationWork.createObserver();
  const compiler = new AutoMovieCompiler({ observe: tracker.observe });
  try {
    const prepared: TakeCompute.IPrepared = TakeCompute.prepare(broken, undefined, undefined, undefined, undefined, compiler);
    const first = prepared.record(FILM_FPS);
    assert.ok(!("track" in first), "an unknown body is an error");
    assert.equal(first.take, null, "the composition has nobody and nothing else to draw");
    assert.ok(first.errors?.some((error) => error.path === "performers.body"));
    tracker.reset();
    const second = prepared.record(SCENE_FPS);
    assert.deepEqual([tracker.counts.phases, tracker.counts.actions], [{}, 0], "a failed preparation is never recomputed");
    assert.ok(!("track" in second));
  } finally {
    compiler.close();
  }
});
