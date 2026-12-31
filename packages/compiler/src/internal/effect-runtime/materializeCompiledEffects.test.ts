import type {
  IAutoMovieCompiledEffect,
  IAutoMovieCompiledEnvironment,
  IAutoMovieShotEffectCue,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { filmEffectWorld } from "../test/engine/filmEffectWorld";
import { filmEffectZone } from "../test/engine/filmEffectZone";
import { nodeCanonicalDigest } from "../test/engine/nodeCanonicalDigest";
import { materializeCompiledEffects } from "./materializeCompiledEffects";

describe("Effect compiled streams", (): void => {
  /**
   * Effect streams preserve their owner protocol, ordered cue identity and
   * independent input data.
   *
   * Scenarios:
   *
   * 1. Materialize sorted cues, tell each one without a zone, a recipe, a time or a name
   *    of its own beside the others and preserve optional events.
   * 2. Check shot/film domain-separated seeds, canonical digests and requested
   *    clocks.
   * 3. Mutate emitted bounds, recipe and intensity without changing authored inputs.
   */
  test("effect streams preserve their owner protocol, ordered cue identity and independent input data", (): void => {
    const base = filmEffectWorld();
    const yard = filmEffectZone("yard");
    const recipes = base.recipes;
    const zones = [
      yard,
      filmEffectZone("gate", "fog-recipe", 5),
      filmEffectZone("ruin", "missing-recipe", 9),
    ];
    const cues: IAutoMovieShotEffectCue[] = [
      { id: "b", zone: "gate", start: 1, end: 2, intensity: { from: 0, to: 1 } },
      {
        id: "a",
        zone: "yard",
        start: 0,
        end: 1,
        intensity: { from: 1, to: 0.5 },
        event: "door-opens",
      },
      {
        id: "lost",
        zone: "moat",
        start: 0,
        end: 1,
        intensity: { from: 1, to: 1 },
      },
      {
        id: "orphan",
        zone: "ruin",
        start: 0,
        end: 1,
        intensity: { from: 1, to: 1 },
      },
    ];

    // One cue without a stream takes no other cue with it.
    const mixed = materializeCompiledEffects({
      type: "shot", recipes, zones, shot: "shot-1", fixedStepSeconds: 1 / 30,
      cues: [...cues, cues[0]!, { ...cues[1]!, id: "empty", end: 0 },
        { ...cues[1]!, id: "long", start: -Number.MAX_VALUE, end: Number.MAX_VALUE }],
    });
    assert.ok(!mixed.success);
    assert.deepEqual(mixed.value.map(({ id }) => id), ["a", "b"]);
    assert.deepEqual(mixed.errors.map(({ value }) => value), ["moat", "ruin", "b", 0, null]);
    assert.deepEqual(mixed.errors.map(({ kind, segments }) => [kind, ...segments]), [
      ["parameter", "cues", 2, "zone"], ["parameter", "cues", 3, "zone"],
      ["parameter", "cues", 4, "id"], ["parameter", "cues", 5, "end"],
      ["parameter", "cues", 6, "end"],
    ]);
    assert.match(mixed.errors[0]!.reason, /No effect zone is named "moat"/);
    assert.match(mixed.errors[1]!.reason, /No effect recipe is named "missing-recipe"/);
    const shot: IAutoMovieCompiledEffect[] =
      materializeCompiledEffects({
        type: "shot",
        recipes,
        zones,
        shot: "shot-1",
        fixedStepSeconds: 1 / 30,
        cues: cues.slice(0, 2),
      }).value;
    assert.deepEqual(shot.map(
        (
          stream: IAutoMovieCompiledEffect,
        ): {
          id: string;
          zone: string;
          kind: IAutoMovieCompiledEffect["kind"];
          event: string | null;
          window: number[];
          step: number;
        } => ({
          id: stream.id,
          zone: stream.zone,
          kind: stream.kind,
          event: stream.event ?? null,
          window: [stream.start, stream.end],
          step: stream.fixedStepDuration,
        }),
      ), [
        {
          id: "a",
          zone: "yard",
          kind: "fog",
          event: "door-opens",
          window: [0, 1],
          step: 1 / 30,
        },
        {
          id: "b",
          zone: "gate",
          kind: "fog",
          event: null,
          window: [1, 2],
          step: 1 / 30,
        },
      ], "shot streams are ordered, and carry their event");
    const compile = (name: string, id: string) => materializeCompiledEffects({
      type: "shot", recipes, zones, shot: name, fixedStepSeconds: 1 / 30, cues: [{ ...cues[1]!, id }],
    }).value[0]!;
    assert.deepEqual(compile("shot-1", "a"), shot[0]);
    assert.notEqual(compile("shot-2", "a").seed, shot[0]!.seed);
    assert.notEqual(compile("shot-1", "c").seed, shot[0]!.seed);
    for (const stream of shot)
      assert.equal(stream.digest, nodeCanonicalDigest({ ...stream, digest: undefined }));
    shot[0]!.bounds.min.x = 99;
    shot[0]!.recipe.seed = 99;
    shot[0]!.intensity.from = 99;
    assert.deepEqual([
        yard.bounds.min.x,
        recipes[0]!.seed,
        cues[1]!.intensity.from,
      ], [-1, 7, 1], "emitted data does not alias the authored inputs or cue");

    const owner: { production: string; film: string } = {
      production: "p",
      film: "f",
    };
    const film: IAutoMovieCompiledEffect =
      materializeCompiledEffects({
        type: "film",
        recipes,
        zones,
        seedOwner: owner,
        fixedStepSeconds: 0.125,
        cues: [cues[1]!],
      }).value[0]!;
    const another = (film: string) => materializeCompiledEffects({
      type: "film", recipes, zones, seedOwner: { ...owner, film }, fixedStepSeconds: 0.125, cues: [cues[1]!],
    }).value[0]!;
    assert.deepEqual(another(owner.film), film);
    assert.notEqual(another("second").seed, film.seed);
    assert.notEqual(film.seed, shot[0]!.seed);
    assert.equal(film.fixedStepDuration, 0.125);
    assert.equal(film.digest, nodeCanonicalDigest({ ...film, digest: undefined }));
  });

  test("an invalid fixed step falls back to the inspection step rather than staging time tolerance", (): void => {
    const tables = filmEffectWorld();
    const cue: IAutoMovieShotEffectCue = {
      id: "a",
      zone: "yard",
      start: 0,
      end: 1,
      intensity: { from: 1, to: 1 },
    };
    const invalid = materializeCompiledEffects({
      type: "shot",
      ...tables,
      shot: "shot-1",
      fixedStepSeconds: 0,
      cues: [cue],
    });
    assert.equal(invalid.success, false);
    assert.equal(invalid.value.length, 1);
    assert.equal(invalid.value[0]!.fixedStepDuration, 1 / 30);
  });

  test("admits each shared recipe once across many cues while preserving per-cue finding segments (D4)", (): void => {
    const baseTables = filmEffectWorld();
    const rawRecipe = baseTables.recipes[0]!;
    let emissionReads: number = 0;
    const countedRecipe = {
      ...rawRecipe,
      emission: { ...rawRecipe.emission, rate: -1 },
    };
    const proxiedRecipe = new Proxy(countedRecipe, {
      get: (target, prop) => {
        if (prop === "emission") ++emissionReads;
        return Reflect.get(target, prop, target);
      },
    });
    const cueCount: number = 12;
    const cues: IAutoMovieShotEffectCue[] = Array.from({ length: cueCount }, (_, i) => ({
      id: `cue-${String(i).padStart(2, "0")}`,
      zone: "yard",
      start: i,
      end: i + 1,
      intensity: { from: 1, to: 1 },
    }));
    const result = materializeCompiledEffects({
      type: "shot",
      recipes: [proxiedRecipe],
      zones: baseTables.zones,
      shot: "shot-shared",
      fixedStepSeconds: 1 / 30,
      cues,
    });
    assert.equal(result.success, false);
    assert.equal(result.value.length, cueCount);
    assert.equal(result.errors.length, cueCount);
    for (let i: number = 0; i < cueCount; ++i)
      assert.deepEqual(result.errors[i]!.segments, ["cues", i, "recipe", "emission", "rate"]);
    // Without per-recipe caching, admitEffectTransport reads `recipe.emission` for every cue (12+ reads
    // from admission alone); caching admits the invalid recipe once and clones the mended recipe cleanly.
    assert.ok(emissionReads <= 4, `expected <= 4 emission reads on input recipe, got ${emissionReads}`);
  });

  test("reads an effect zone from a place", (): void => {
    const tables = filmEffectWorld();
    const directZone = filmEffectZone("yard", "fog-recipe", 11);
    const placementBounds = {
      min: { ...directZone.bounds.min },
      max: { ...directZone.bounds.max },
    };
    const identity = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const place: Pick<IAutoMovieCompiledEnvironment, "placements"> = {
      placements: [
        {
          id: "courtyard/mist-box",
          entryId: "mist-entry",
          path: ["courtyard", "mist-box"],
          iterations: [],
          frame: identity,
          model: null,
          bounds: placementBounds,
          anchored: true,
          anchoredParts: [],
        },
        {
          id: "courtyard/empty-box",
          entryId: "empty-entry",
          path: ["courtyard", "empty-box"],
          iterations: [],
          frame: identity,
          model: null,
          bounds: null,
          anchored: true,
          anchoredParts: [],
        },
      ],
    };
    const cue: IAutoMovieShotEffectCue = {
      id: "mist",
      zone: "yard",
      start: 0,
      end: 2,
      intensity: { from: 0.5, to: 1 },
    };
    const owner = { production: "p", film: "f" };

    // Both placement id and entryId resolve to the exact same bounds, seed, and digest as a direct zone.
    for (const ref of ["courtyard/mist-box", "mist-entry"]) {
      const directShot = materializeCompiledEffects({
        type: "shot",
        recipes: tables.recipes,
        zones: [directZone],
        shot: "shot-place",
        fixedStepSeconds: 1 / 30,
        cues: [cue],
      });
      const fromPlaceShot = materializeCompiledEffects({
        type: "shot",
        recipes: tables.recipes,
        zones: [{ id: "yard", recipe: "fog-recipe", seed: 11, placement: ref }],
        place,
        shot: "shot-place",
        fixedStepSeconds: 1 / 30,
        cues: [cue],
      });
      assert.equal(fromPlaceShot.success, true);
      assert.deepEqual(fromPlaceShot.value, directShot.value);

      const directFilm = materializeCompiledEffects({
        type: "film",
        recipes: tables.recipes,
        zones: [directZone],
        seedOwner: owner,
        fixedStepSeconds: 1 / 30,
        cues: [cue],
      });
      const fromPlaceFilm = materializeCompiledEffects({
        type: "film",
        recipes: tables.recipes,
        zones: [{ id: "yard", recipe: "fog-recipe", seed: 11, placement: ref }],
        place,
        seedOwner: owner,
        fixedStepSeconds: 1 / 30,
        cues: [cue],
      });
      assert.equal(fromPlaceFilm.success, true);
      assert.deepEqual(fromPlaceFilm.value, directFilm.value);
      fromPlaceFilm.value[0]!.bounds.min.x = 42;
      assert.equal(placementBounds.min.x, directZone.bounds.min.x);
    }

    // Missing placement or null bounds produces a finding while preserving valid sibling cues.
    const partial = materializeCompiledEffects({
      type: "shot",
      recipes: tables.recipes,
      zones: [
        { id: "ok", recipe: "fog-recipe", seed: 11, placement: "courtyard/mist-box" },
        { id: "missing", recipe: "fog-recipe", seed: 12, placement: "courtyard/absent" },
        { id: "boundless", recipe: "fog-recipe", seed: 13, placement: "courtyard/empty-box" },
      ],
      place,
      shot: "shot-place",
      fixedStepSeconds: 1 / 30,
      cues: [
        { ...cue, id: "good", zone: "ok" },
        { ...cue, id: "no-placement", zone: "missing" },
        { ...cue, id: "no-bounds", zone: "boundless" },
      ],
    });
    assert.equal(partial.success, false);
    assert.deepEqual(partial.value.map(({ id }) => id), ["good"]);
    assert.deepEqual(
      partial.errors.map(({ kind, segments, value }) => [kind, ...segments, value]),
      [
        ["parameter", "cues", 1, "zone", "missing"],
        ["parameter", "cues", 2, "zone", "boundless"],
      ],
    );
  });
});
