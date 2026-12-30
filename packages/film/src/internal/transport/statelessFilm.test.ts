import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieProductionReader,
  IAutoMovieSequence,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmOperations } from "../../operations/AutoMovieFilmOperations";
import type { IBinding } from "../binding/IBinding";
import type { filmQueries } from "../binding/filmQueries";
import { exposure } from "../camera/exposure";
import { placeCamera } from "../camera/placeCamera";
import { projection } from "../camera/projection";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { layoutEdit } from "../edit-clock/layoutEdit";
import { prepareProduction } from "../reader/prepareProduction";
import { postMotion } from "../test/staged/postMotion";

describe("AutoMovieFilmOperations.stateless", () => {
  test("reuses one frozen stateless surface and clock across calls and refuses invalid rate", () => {
    const first = AutoMovieFilmOperations.stateless();
    const second = AutoMovieFilmOperations.stateless();
    assert.strictEqual(first, second);
    assert.equal(Object.isFrozen(first), true);
    assert.equal(Object.isFrozen(first.clock), true);
    assert.strictEqual(first.clock, AutoMovieFilmOperations.transport().clock);

    const rate = first.clock.rate(24);
    assert.ok(rate.success);
    assert.deepEqual(first.clock.frameCount(2, rate.value, "nearest"), {
      success: true,
      value: 48,
    });
    const invalid = first.clock.rate(0);
    assert.equal(invalid.success, false);
  });

  test("reads schedule, events and sound from a retained production reader and refuses unrecognized readers", () => {
    const origin = { x: 0, y: 0, z: 0 };
    const motion = postMotion(origin, origin);
    const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
      id: "stateless-seq",
      name: null,
      type: "sequence",
      rate: { numerator: 24, denominator: 1 },
      entries: [
        {
          type: "play",
          id: "play-0",
          requiredEvents: ["cue-1", "missing"],
          shot: { type: "reference", target: "shot", id: "shot-0" },
          trim: { type: "seconds", start: 0, duration: 1 },
          playbackRate: 1,
          transition: null,
        },
      ],
    };
    const source = {
      start: exactSeconds(0),
      end: exactSeconds(2),
      events: [{ id: "cue-1", second: exactSeconds(0.5) }],
    };
    const laid = layoutEdit(sequence, new Map([["play-0", source]]));
    assert.ok(laid.success);
    const binding: IBinding = {
      selection: { target: "shot", id: "shot-0" },
      scene: { target: "scene", id: "sc" },
      sceneName: null,
      staging: {
        selection: { target: "staging", id: "st" },
        tolerance: { distance: 0.01, angle: 0.1, time: 0.001 },
        replaces: new Map(),
        grounds: new Set(),
        asked: { staging: { target: "staging", id: "st" } },
        compiled: {
          motion,
          report: {
            statements: [],
          } as unknown as IBinding["staging"]["compiled"]["report"],
        },
      },
      before: [],
      environment: null,
      models: [],
      shot: {
        type: "shot",
        id: "shot-0",
        name: null,
        source: {
          start: { type: "second", seconds: 0 },
          end: { type: "second", seconds: 2 },
        },
        subjects: [],
        editorialMarkers: [],
        practicalSurfaces: [],
        surfaceGraphics: [],
        fonts: [],
        flames: [],
        events: [
          {
            id: "cue-1",
            kind: "arrival",
            subjects: ["post"],
            at: { type: "second", seconds: 0.5 },
          },
        ],
        placement: {
          type: "fixed",
          frame: {
            position: { x: 0, y: 0, z: 4 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        solve: { type: "track" },
        lens: {
          focalLength: 50,
          sensorWidth: 36,
          sensorHeight: 24,
          shiftX: 0,
          shiftY: 0,
          near: 0.1,
          far: 100,
        },
        focus: { type: "distance", metres: 4 },
        exposure: {
          aperture: 4,
          shutter: 1 / 48,
          iso: 100,
          circleOfConfusion: 0.03,
        },
        adjustments: [],
        clearance: { type: "refuse", radius: 0.1 },
        lightSet: null,
      },
      range: source,
    };
    const queries: ReturnType<typeof filmQueries> = {
      projection: (_req, lens) => ({ success: true, value: projection(lens)! }),
      exposure: (_req, input) => ({ success: true, value: exposure(input) }),
      placement: (_req, key) => ({ success: true, value: placeCamera(key) }),
    };
    const prepared = prepareProduction(
      {} as unknown as IAutoMovieCompilerRequest,
      queries,
      {
        sequence,
        edit: laid.value,
        bindings: new Map([["play-0", binding]]),
      },
    );
    assert.ok(!prepared.success && prepared.value);

    const film = AutoMovieFilmOperations.stateless();
    const schedule = film.schedule(prepared.value);
    assert.ok(schedule.success);
    assert.equal(schedule.value.frames.length, 24);
    const events = film.events(prepared.value);
    assert.ok(events.success);
    for (const answer of [schedule, events])
      assert.deepEqual(answer.warnings?.map((w) => [w.severity, w.segments, w.value]),
        [["error", ["entries", 0, "requiredEvents", 1], "missing"]]);
    assert.deepEqual(
      events.value.map(({ id, frame }) => [id, frame]),
      [["cue-1", 12]],
    );
    Reflect.set(events.value[0]!, "id", "changed");
    assert.equal(film.events(prepared.value).value?.[0]?.id, "cue-1");
    const sound = film.sound(prepared.value);
    assert.ok(sound.success);

    const foreign = {
      type: "production",
      sequenceId: "foreign",
    } as unknown as IAutoMovieProductionReader;
    const staleSchedule = film.schedule(foreign);
    assert.equal(staleSchedule.success, false);
    assert.equal(staleSchedule.errors[0]?.kind, "stale");
    const staleEvents = film.events(foreign);
    assert.equal(staleEvents.success, false);
    assert.equal(staleEvents.errors[0]?.kind, "stale");
    const foreignSound = film.sound(foreign);
    assert.equal(foreignSound.success, false);
  });
});
