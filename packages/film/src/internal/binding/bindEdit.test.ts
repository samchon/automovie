import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerStaging,
  IAutoMovieStagedInstant,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmOperations } from "../../operations/AutoMovieFilmOperations";
import { bindEdit } from "./bindEdit";

interface IMember {
  readonly type: string;
  readonly id: string;
}

const reference = (target: string, id: string): object => ({ type: "reference", target, id });
const act = (scene: number): string => `act${scene}`;

/**
 * Bind a film whose scenes each go on from the one before, at `begins` seconds of it.
 * Every scene lasts 5 s and is shown by the same number of shots, scene after scene.
 */
function sceneInputs(
  scenes: number,
  shots: number,
  begins: number = 1,
  instants: readonly IAutoMovieStagedInstant[] = [],
  pass?: number,
): {
  readonly request: IAutoMovieCompilerRequest;
  readonly motions: readonly IAutoMovieStagedMotion[];
  readonly asked: readonly IAutoMovieCompilerStaging.IRequest[];
} {
  const members: IMember[] = [];
  const entries: object[] = [];
  const motions: IAutoMovieStagedMotion[] = [];
  for (let scene: number = 0; scene < scenes; ++scene) {
    motions.push({ interval: { start: 0, end: 5 }, instants, events: [], bodies: [] } as unknown as IAutoMovieStagedMotion);
    members.push(
      { type: "staging", id: act(scene), bodies: [], tolerance: { distance: 0.01, angle: 0.1, time: 0.001 } } as IMember,
      { type: "scene", id: `scene${scene}`, name: null, staging: reference("staging", act(scene)), environment: null,
        continues: scene === 0 ? undefined
          : { scene: reference("scene", `scene${scene - 1}`), at: { type: "second", seconds: begins } } } as IMember,
    );
    for (let shot: number = 0; shot < shots; ++shot) {
      const id: string = `shot${scene}.${shot}`;
      members.push({ type: "shot", id, name: null, scene: reference("scene", `scene${scene}`), subjects: [],
        source: {
          start: pass === undefined
            ? { type: "second", seconds: 0 }
            : { type: "moment", path: ["turn"], passes: [pass], side: "at", offset: 0 },
          end: { type: "second", seconds: 5 },
        },
        solve: { type: "continuous" }, clearance: { type: "refuse", radius: 0.1 } } as IMember);
      entries.push({ type: "play", id, shot: reference("shot", id), trim: { type: "seconds", start: 0, duration: 5 },
        playbackRate: 1, transition: null });
    }
  }
  members.push({ type: "sequence", id: "film", name: null, rate: { numerator: 24, denominator: 1 }, entries } as IMember);
  const context = {
    index: () => [],
    member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
      const found = scope.length ? undefined : members.find((item) => item.type === target && item.id === id);
      return found && { field: (name: string) => ({ value: (found as unknown as Record<string, unknown>)[name] }) };
    },
  };
  const asked: IAutoMovieCompilerStaging.IRequest[] = [];
  const request = {
    run: (_site: unknown, read: (context: unknown) => unknown) => read(context),
    staging: {
      compile(input: IAutoMovieCompilerStaging.IRequest) {
        asked.push(input);
        const { id } = input.staging as IMember;
        const motion = motions.find((_, scene) => act(scene) === id);
        return { success: true, value: { motion, report: { statements: [] } } };
      },
    },
  } as unknown as IAutoMovieCompilerRequest;
  return { request, motions, asked };
}

function bind(...args: Parameters<typeof sceneInputs>) {
  const { request, motions, asked } = sceneInputs(...args);
  return { result: bindEdit(request, "film"), motions, asked };
}

describe("bindEdit", (): void => {
  test("installed layout reads the necessary moments without evaluating cameras", (): void => {
    for (const count of [8, 16]) {
      for (const pass of [undefined, -1]) {
        let reads: number = 0;
        const instants = Array.from({ length: count }, (_, i) => ({
          get statement() {
            ++reads;
            return { path: ["turn"], passes: [i] };
          },
          second: i === count - 1 ? 0 : 1,
        }));
        const { request, asked } = sceneInputs(1, count, 1, instants, pass);
        const film = AutoMovieFilmOperations.install({
          register: () => () => assert.fail("A layout needs no camera query"),
        } as unknown as IAutoMovieCompilerRegistry)(request);
        assert.equal(reads, 0);
        assert.equal(asked.length, 0);
        const layout = film.layout("film");
        assert.ok(layout.success);
        assert.equal(layout.value.entries.length, count);
        assert.equal(layout.value.duration, 5 * count);
        assert.deepEqual(layout.value.rate, { numerator: 24, denominator: 1 });
        assert.equal(asked.length, 1);
        assert.equal(reads, pass === undefined ? 0 : count);
      }
    }
  });

  test("opens each moment index once per scene for all its shots", (): void => {
    const costs: number[] = [];
    for (const count of [8, 16]) {
      let reads: number = 0;
      const instants = Array.from({ length: count }, (_, pass) => ({
        get statement() {
          ++reads;
          return { path: ["turn"], passes: [pass] };
        },
        second: pass === count - 1 ? 0 : 1,
      }));
      assert.ok(bind(1, count, 1, instants).result.success);
      assert.equal(reads, 0);
      const { result, asked } = bind(1, count, 1, instants, -1);
      assert.ok(result.success);
      assert.equal(result.value.bindings.size, count);
      assert.equal(asked.length, 1);
      costs.push(reads);
      const miss = bind(1, count, 1, instants, count).result;
      assert.ok(!miss.success);
      assert.deepEqual(miss.errors.map(({ segments }) => segments),
        Array.from({ length: count }, (_, i) => ["entries", i, "shot", "source", "start"]));
      assert.ok(miss.errors.every(({ reason }) => reason.includes("turn#0, turn#1")));
    }
    assert.deepEqual(costs, [8, 16]);
  });

  test("compiles each scene once, however many shots show it or a later one", (): void => {
    for (const shots of [1, 4]) {
      const { result, motions, asked } = bind(3, shots);
      assert.ok(result.success);
      assert.equal(result.value.bindings.size, 3 * shots);
      assert.deepEqual(asked.map(({ staging }) => (staging as IMember).id), [act(0), act(1), act(2)]);
      // Each later scene begins with the state of the one before it.
      assert.equal(asked[0]!.continues, undefined);
      for (const scene of [1, 2]) {
        assert.equal(asked[scene]!.continues!.motion, motions[scene - 1]);
        assert.equal(asked[scene]!.continues!.second, 1);
      }
    }
  });

  test("tells every play what is wrong with a scene before its own", (): void => {
    const { result } = bind(3, 2, -1);
    assert.ok(!result.success && result.value);
    const later = ["scene", "continues"];
    assert.deepEqual(result.errors.map(({ segments }) => segments), [
      ["entries", 2, "shot", ...later, "at"],
      ["entries", 3, "shot", ...later, "at"],
      ["entries", 4, "shot", ...later, ...later, "at"],
      ["entries", 4, "shot", ...later, "at"],
      ["entries", 5, "shot", ...later, ...later, "at"],
      ["entries", 5, "shot", ...later, "at"],
    ]);
  });

  test("CAP03 edit clock operations skip shot picture data and current-entry inspect skips unrelated scenes", (): void => {
    const pictureFields: ReadonlySet<string> = new Set([
      "staging.bodies",
      "shot.practicalSurfaces",
      "shot.surfaceGraphics",
      "shot.fonts",
      "shot.flames",
      "shot.placement",
      "shot.lens",
      "shot.focus",
      "shot.exposure",
      "shot.adjustments",
      "shot.lightSet",
    ]);
    for (const count of [8, 16]) {
      const members: IMember[] = [];
      const entries: object[] = [];
      const motions: Map<string, IAutoMovieStagedMotion> = new Map();
      for (let i: number = 0; i < count; ++i) {
        const stagingId = `st-${i}`;
        const sceneId = `sc-${i}`;
        const shotId = `sh-${i}`;
        motions.set(stagingId, {
          interval: { start: 0, end: 2 },
          instants: [],
          events: [],
          groups: [],
          bodies: [],
        } as unknown as IAutoMovieStagedMotion);
        members.push(
          { type: "staging", id: stagingId, bodies: [], tolerance: { distance: 0.01, angle: 0.1, time: 0.001 } } as IMember,
          { type: "scene", id: sceneId, name: null, staging: reference("staging", stagingId), environment: null } as IMember,
          {
            type: "shot",
            id: shotId,
            name: null,
            scene: reference("scene", sceneId),
            subjects: [],
            source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 2 } },
            editorialMarkers: [{ id: `m-${i}`, label: `M${i}`, startSeconds: 0.25, endSeconds: 0.75 }],
            events: [{ id: `ev-${i}`, kind: "arrival", subjects: ["hero"], at: { type: "second", seconds: 0.5 } }],
            placement: { type: "fixed", frame: { position: { x: 0, y: 0, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
            solve: { type: "continuous" },
            lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
            focus: { type: "distance", metres: 4 },
            exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
            clearance: { type: "refuse", radius: 0.1 },
            lightSet: null,
          } as IMember,
        );
        entries.push({
          type: "play",
          id: `play-${i}`,
          shot: reference("shot", shotId),
          trim: { type: "seconds", start: 0, duration: 2 },
          playbackRate: 1,
          transition: null,
        });
      }
      members.push({
        type: "sequence",
        id: "cap03",
        name: null,
        rate: { numerator: 24, denominator: 1 },
        entries,
      } as IMember);

      let pictureReads: number = 0;
      const compiledScenes: string[] = [];
      const context = {
        index: () => [],
        member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
          const found = scope.length ? undefined : members.find((item) => item.type === target && item.id === id);
          return (
            found && {
              field: (name: string) => {
                if (pictureFields.has(`${target}.${name}`)) ++pictureReads;
                return { value: (found as unknown as Record<string, unknown>)[name] };
              },
            }
          );
        },
      };
      const request = {
        run: (_site: unknown, read: (ctx: unknown) => unknown) => read(context),
        staging: {
          compile(input: IAutoMovieCompilerStaging.IRequest) {
            const { id } = input.staging as IMember;
            compiledScenes.push(id);
            return { success: true, value: { motion: motions.get(id), report: { statements: [] } } };
          },
        },
      } as unknown as IAutoMovieCompilerRequest;
      const film = AutoMovieFilmOperations.install({
        register: () => () => assert.fail("CAP03 clock operations need no camera query"),
      } as unknown as IAutoMovieCompilerRegistry)(request);

      const layout = film.layout("cap03");
      assert.ok(layout.success);
      assert.equal(layout.value.duration, 2 * count);
      const schedule = film.schedule("cap03");
      assert.ok(schedule.success);
      assert.equal(schedule.value.editorialMarkers.length, count);
      const anchor = film.anchor({ type: "current", sequenceId: "cap03", entryId: "play-1" }, 2, "after");
      assert.ok(anchor.success);
      assert.equal(anchor.value.entryId, "play-1");
      assert.equal(pictureReads, 0);

      // Targeted current-entry binding for play-0 compiles only st-0 (never st-1..st-(N-1))
      // and projects picture fields only for play-0 (not for unrelated entries).
      compiledScenes.length = 0;
      pictureReads = 0;
      const targeted = bindEdit(request, "cap03", { mode: "clock", entryId: "play-0" });
      assert.ok(targeted.success);
      assert.deepEqual(compiledScenes, ["st-0"]);
      assert.ok(pictureReads > 0 && pictureReads <= pictureFields.size);

      // Positive control: full bindEdit projects picture fields for all N plays.
      const singleShotReads: number = pictureReads;
      pictureReads = 0;
      const full = bindEdit(request, "cap03");
      assert.ok(full.success);
      assert.equal(pictureReads, count * singleShotReads);
    }
  });
});
