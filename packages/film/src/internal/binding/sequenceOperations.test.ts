import type {
  IAutoMovieCompilerRequest,
  IAutoMovieShot,
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmCamera } from "../../services/AutoMovieFilmCamera";
import { sequenceOperations } from "./sequenceOperations";

function restingBall(events: readonly IAutoMovieStagedEvent[]): IAutoMovieStagedMotion {
  const rig = AutoMovieKinematicsRigAdmission.admit({ rig: {
    type: "rig", id: "sphere", links: [{ id: "ball", mass: null, solids: [] }],
  } });
  assert.ok(rig.success);
  const interval = { start: 0, end: 8 };
  const times = Float64Array.of(0, 8);
  return {
    type: "staged-motion", staging: "trial", digest: "", interval, relations: [], events: [...events], instants: [],
    curves: [
      { kind: "place", width: 3, times, coefficients: new Float64Array(12) },
      { kind: "attitude", width: 4, times, coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
    ],
    orders: [{ interval, bodies: Int32Array.of(0) }],
    bodies: [{ id: "ball", rig: rig.value, exists: [interval], coordinates: new Int32Array(0), still: new Float64Array(0),
      placements: [{ type: "free", interval, place: 0, attitude: 1 }], loose: [] }],
  };
}

/** Supply the compiler's fields and staged motion. Film binds the shot and projects both kinds of event. */
function project(
  shotId: string,
  declarations: readonly [string, number][],
  staged: readonly IAutoMovieStagedEvent[] = [],
): ReturnType<typeof sequenceOperations> {
  const shot: IAutoMovieShot = {
    type: "shot", id: shotId, name: null, scene: { type: "reference", target: "scene", id: "studio" },
    source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 8 } },
    subjects: [],
    events: declarations.map(([id, seconds]): IAutoMovieShot.IEvent => ({
      id, kind: "arrival", subjects: ["ball"], at: { type: "second", seconds },
    })),
    placement: { type: "fixed", frame: {
      position: { x: 0, y: 0, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    } },
    solve: { type: "track" },
    lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
    focus: { type: "distance", metres: 4 },
    exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
    clearance: { type: "refuse", radius: 0.1 },
    lightSet: null,
  };
  const members = [
    shot,
    { type: "sequence", id: "seq", name: null, rate: { numerator: 24, denominator: 1 }, entries: [{
      type: "play", id: "play-0", shot: { type: "reference", target: "shot", id: shotId },
      trim: { type: "seconds", start: 1, duration: 2 }, playbackRate: 2, transition: null,
    }] },
    { type: "scene", id: "studio", name: null, environment: null,
      staging: { type: "reference", target: "staging", id: "trial" } },
    { type: "staging", id: "trial", tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      bodies: [{ id: "ball", rig: { type: "reference", target: "rig", id: "sphere" } }] },
  ];
  const context = {
    index: () => [],
    member(target: string, id: string, scope: readonly unknown[] = []) {
      const item = scope.length ? undefined : members.find((m) => m.type === target && m.id === id);
      return item && { field: (key: string) => ({ value: (item as unknown as Record<string, unknown>)[key] }) };
    },
  };
  const motion = restingBall(staged);
  const request = {
    run: (_site: unknown, read: (context: unknown) => unknown) => read(context),
    staging: { compile: () => ({ success: true, value: { motion, report: { statements: [] } } }) },
  } as unknown as IAutoMovieCompilerRequest;
  return sequenceOperations(request, {
    projection: (_, lens) => ({ success: true, value: AutoMovieFilmCamera.projection(lens) }),
    exposure: (_, input) => ({ success: true, value: AutoMovieFilmCamera.exposure(input) }),
    placement: (_, key) => ({ success: true, value: AutoMovieFilmCamera.frame(key) }),
  });
}

for (const [shotId, id] of [["yard", "thunder"], ["handoff", "offer"]] as const)
  test(`projects ${id} from the shot onto frame 12 of the double-speed trim`, () => {
    const film = project(shotId, [[id, 2]]);
    const prepared = film.prepare("seq");
    assert.ok(prepared.success);
    for (const input of ["seq", prepared.value]) {
      const events = film.events(input);
      assert.ok(events.success);
      assert.deepEqual(events.value, [{
        id, shotId, entryId: "play-0", shotSecond: 2, filmSecond: 2, productionSecond: 0.5, frame: 12,
      }]);
    }
  });

test("includes the trim start and excludes its end for both declarations and staged events", () => {
  const staged = [0.5, 1, 2, 3].map((second, index): IAutoMovieStagedEvent => ({
    second, statement: { path: [index === 2 ? "offer" : "mark-" + index], passes: [] },
    kind: "begin", bodies: Int32Array.of(0), relation: -1,
    normal: null, point: { x: 1, y: 2, z: 3 }, impulse: null, speed: null,
  }));
  const film = project("handoff", [["before", 0.5], ["start", 1], ["end", 3]], staged);
  const prepared = film.prepare("seq");
  assert.ok(prepared.success);
  const start = { shotId: "handoff", entryId: "play-0", shotSecond: 1, filmSecond: 1, productionSecond: 0, frame: 0 };
  for (const input of ["seq", prepared.value]) {
    const events = film.events(input);
    assert.ok(events.success);
    assert.deepEqual(events.value, [
      { ...start, id: "start" },
      { ...start, id: "mark-1@begin", staged: staged[1] },
      { id: "offer@begin", staged: staged[2], shotId: "handoff", entryId: "play-0",
        shotSecond: 2, filmSecond: 2, productionSecond: 0.5, frame: 12 },
    ]);
  }
});
