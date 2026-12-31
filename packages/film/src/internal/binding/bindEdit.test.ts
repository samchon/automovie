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
import { activeLayers } from "../edit-clock/activeLayers";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { postMotion } from "../test/staged/postMotion";
import { statelessFilm } from "../transport/statelessFilm";
import type { IBinding } from "./IBinding";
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
  edit?: object,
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
  members.push({ type: "sequence", id: "film", name: null, rate: { numerator: 24, denominator: 1 }, entries, ...edit } as IMember);
  const context = {
    service<I, O>(_name: string, evaluate: (input: I) => O, input: I): O {
      return evaluate(input);
    },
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
  test("a targeted overlapping clip keeps the full edit clock and fault on both limits", () => {
    const clips = ["A", "B"].map((id, start) => ({
      id, start, shot: reference("shot", "shot0." + start),
      trim: { type: "seconds", start: 0, duration: 2 }, playbackRate: 1,
    }));
    const { request } = sceneInputs(1, 2, 1, [], undefined, {
      entries: [{ type: "gap", id: "bed", frames: 96, filler: { r: 0, g: 0, b: 0, a: 1, hex: null } }],
      layers: [{ id: "line", clips }],
    });
    const full = bindEdit(request, "film");
    const targeted = bindEdit(request, "film", { entryId: "B", mode: "clock" });
    assert.ok(!full.success && !targeted.success && full.value && targeted.value);
    assert.deepEqual(targeted.errors, full.errors);
    assert.deepEqual(full.errors.map((error) => error.segments), [["layers", 0, "clips", 1, "start"]]);
    for (const { edit } of [targeted.value, full.value]) {
      assert.deepEqual(edit.layers.map(({ entry }) => [entry.entryId, entry.start, entry.end, entry.play?.central.start]),
        [["A", 0, 2, 0], ["B", 2, 3, 1]]);
      assert.deepEqual([2, 3].flatMap((time) => [true, false].map((left) =>
        activeLayers(edit, exactSeconds(time), left).map(({ entry }) => entry.entryId))),
      [["A"], ["B"], ["B"], []]);
    }
  });

  test.each([16, 32])("prepares one or all outputs of %i scenes without expanding earlier rows", (count) => {
    for (const all of [false, true]) {
      const last = "shot" + (count - 1) + ".0";
      const { request } = sceneInputs(count, 1, 1, [], undefined, all ? undefined : {
        entries: [{ type: "play", id: last, shot: reference("shot", last), trim: null, playbackRate: 1, transition: null }],
      });
      const zero = { x: 0, y: 0, z: 0 };
      const motion = postMotion(zero, zero);
      let expanded = 0;
      let compiled = 0;
      let checked = 0;
      let digests = 0;
      const input = {
        ...request,
        run(site: { selection?: { target: string } }, read: Parameters<typeof request.run>[1]) {
          const result = request.run(site as Parameters<typeof request.run>[0], read);
          if (site.selection?.target !== "shot") return result;
          const raw = result.value as IBinding.IProjected;
          const value = Object.create(Object.prototype, {
            ...Object.getOwnPropertyDescriptors(raw),
            before: { enumerable: true, get() { expanded += raw.before.length; return raw.before; } },
            shot: { enumerable: true, value: {
              ...raw.shot,
              source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 4 } },
              placement: { type: "fixed", frame: { position: { ...zero, z: 5 }, rotation: { ...zero, w: 1 } } },
              lens: { focalLength: 35, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
              focus: { type: "distance", metres: 5 },
              exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
              solve: { type: "track" }, lightSet: null,
            } },
          });
          return { ...result, value };
        },
        trace(run: () => unknown) {
          const value = run();
          const digest = String(compiled);
          return { value, dependency: { complete: true, get digest() { ++digests; return digest; } } };
        },
        staging: {
          compile() {
            ++compiled;
            return { success: true, value: { motion, report: { statements: [] } },
              get warnings() { ++checked; return undefined; } };
          },
        },
      } as unknown as IAutoMovieCompilerRequest;
      const film = AutoMovieFilmOperations.install({ register: (d) => (c, k) => d.execute(c, k) })(input);
      const prepared = film.prepare("film");
      assert.ok(prepared.success);
      const schedule = film.schedule(prepared.value);
      assert.ok(schedule.success);
      const outputs = all ? count : 1;
      assert.equal(schedule.value.frameDependencies?.length, outputs);
      assert.ok(schedule.value.frameDependencies?.every((row) => row.complete));
      assert.equal(compiled, count);
      assert.equal(expanded, 0);
      assert.ok(checked <= count + outputs);
      assert.ok(digests <= 2 * count + 8 * outputs, String(digests));
      assert.deepEqual(statelessFilm().schedule(prepared.value), schedule);
      assert.equal(compiled, count);
      assert.equal(expanded, 0);
    }
  });

  test.each([8, 16])("only full preparation collects dependency chains for %i scenes", (count) => {
    const { request } = sceneInputs(count, 1);
    const clock = bindEdit(request, "film", { mode: "clock" });
    const full = bindEdit(request, "film");
    const target = bindEdit(request, "film", { entryId: `shot${count - 1}.0` });
    assert.ok(clock.success && full.success && target.success);
    assert.deepEqual(clock.value.edit.display, full.value.edit.display);
    assert.deepEqual(target.value.edit.display, full.value.edit.display);
    assert.equal(full.value.entryDependencies?.size, count);
    assert.equal(clock.value.entryDependencies, undefined);
    assert.equal(target.value.entryDependencies, undefined);
  });

  test("a picture reads the asset records of the sequence, and the clock alone does not", (): void => {
    const ledger = { production: "film", assets: [] };
    const { request } = sceneInputs(1, 1, 1, [], undefined, { ledger });
    const fields: string[] = [];
    interface IContext {
      member: (...given: unknown[]) => { field: (name: string) => unknown } | undefined;
    }
    const watched = {
      ...request,
      run: (site: unknown, read: (context: IContext) => unknown) =>
        (request.run as unknown as (site: unknown, read: (context: IContext) => unknown) => unknown)(site, (context) =>
          read({
            ...context,
            member(...given) {
              const member = context.member(...given);
              return member && {
                field(name: string) {
                  fields.push(name);
                  return member.field(name);
                },
              };
            },
          })),
    } as unknown as IAutoMovieCompilerRequest;
    const clock = bindEdit(watched, "film", { mode: "clock" });
    assert.ok(clock.success);
    assert.ok(fields.includes("rate"));
    assert.ok(!fields.includes("ledger"));
    assert.equal(clock.value.sequence.ledger, undefined);
    const full = bindEdit(watched, "film");
    assert.ok(full.success);
    assert.ok(fields.includes("ledger"));
    // An empty list says that no file is recorded, which differs from no ledger.
    assert.deepEqual(full.value.sequence.ledger, ledger);
    assert.deepEqual(clock.value.edit.display, full.value.edit.display);
  });

  test.each([8, 16])("retains one ordered continuation dependency per play for %i scenes", (count) => {
    function collect(change: string | null) {
      const { request, asked } = sceneInputs(count, 1);
      let captures = 0;
      const traced = {
        ...request,
        trace(run: () => unknown) {
          const before = asked.length;
          const value = run();
          const first = before === 0 && asked.length === 1;
          const digest = first ? change : String(++captures);
          return { value, dependency: { complete: digest !== null, digest } };
        },
      } as unknown as IAutoMovieCompilerRequest;
      const result = bindEdit(traced, "film");
      assert.ok(result.success);
      return [...result.value.entryDependencies!.values()];
    }
    const first = collect("first");
    const edited = collect("second");
    const failed = collect(null);
    assert.deepEqual(collect("first"), first);
    assert.equal(first.length, count);
    assert.equal(first.reduce((sum, row) => sum + row.length, 0), 2 * count);
    for (let i = 0; i < count; ++i) {
      assert.equal(first[i]![1]!.complete, true);
      assert.notEqual(first[i]![1]!.digest, edited[i]![1]!.digest);
      assert.deepEqual(failed[i]![1], { complete: false, digest: null });
    }
  });

  test("an omitted gap reserves its id before binding later plays and overlays", (): void => {
    const gap = { type: "gap", id: "X", frames: 0, filler: { r: 0, g: 0, b: 0, a: 1, hex: null } };
    const play = { type: "play", id: "X", shot: reference("shot", "shot0.0"), trim: null, playbackRate: 1, transition: null };
    const { result } = bind(1, 2, 1, [], undefined, {
      entries: [gap, play, { ...gap, id: "valid", frames: 120 }],
      layers: [{ id: "top", clips: [{ ...play, start: 0, shot: reference("shot", "shot0.1") }] }],
    });
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.value.edit.layers, []);
    assert.ok(!result.value.bindings.has("X") && !result.value.entryDependencies?.has("X"));
    assert.deepEqual(result.errors.at(-1)?.segments, ["layers", 0, "clips", 0, "id"]);
  });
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
      const motionScenes: string[] = [];
      const reportScenes: string[] = [];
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
          motion(input: IAutoMovieCompilerStaging.IRequest) {
            const { id } = input.staging as IMember;
            motionScenes.push(id);
            return { success: true, value: motions.get(id) };
          },
          report(input: IAutoMovieCompilerStaging.IRequest) {
            const { id } = input.staging as IMember;
            reportScenes.push(id);
            return { success: true, value: { statements: [] } };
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
      assert.deepEqual(compiledScenes, []);
      assert.deepEqual(reportScenes, []);
      assert.equal(motionScenes.length, 3 * count);

      // Targeted current-entry binding for play-0 compiles only st-0 (never st-1..st-(N-1))
      // and projects picture fields only for play-0 (not for unrelated entries).
      compiledScenes.length = 0;
      motionScenes.length = 0;
      reportScenes.length = 0;
      pictureReads = 0;
      const targeted = bindEdit(request, "cap03", { mode: "clock", entryId: "play-0" });
      assert.ok(targeted.success);
      assert.deepEqual(compiledScenes, ["st-0"]);
      assert.deepEqual(motionScenes, []);
      assert.deepEqual(reportScenes, []);
      assert.ok(pictureReads > 0 && pictureReads <= pictureFields.size);

      // Targeted binding for play-1 uses motion-only for play-0 (no report) and full compile ONLY for play-1.
      const singleShotReads: number = pictureReads;
      compiledScenes.length = 0;
      motionScenes.length = 0;
      reportScenes.length = 0;
      pictureReads = 0;
      const targetedSecond = bindEdit(request, "cap03", { mode: "clock", entryId: "play-1" });
      assert.ok(targetedSecond.success);
      assert.deepEqual(compiledScenes, ["st-1"]);
      assert.deepEqual(motionScenes, ["st-0"]);
      assert.deepEqual(reportScenes, []);
      assert.equal(pictureReads, singleShotReads);

      // Positive control: full bindEdit projects picture fields and compiles reports for all N plays.
      compiledScenes.length = 0;
      motionScenes.length = 0;
      pictureReads = 0;
      const full = bindEdit(request, "cap03");
      assert.ok(full.success);
      assert.equal(pictureReads, count * singleShotReads);
      assert.equal(compiledScenes.length, count);
      assert.deepEqual(motionScenes, []);
    }

    // Unreached named moment in clock mode lazily loads the staging report to preserve the statement outcome reason.
    let unreachedCompiles: number = 0;
    let unreachedMotions: number = 0;
    let unreachedReports: number = 0;
    const unreachedMembers: IMember[] = [
      { type: "staging", id: "st-u", bodies: [], tolerance: { distance: 0.01, angle: 0.1, time: 0.001 } } as IMember,
      { type: "scene", id: "sc-u", name: null, staging: reference("staging", "st-u"), environment: null } as IMember,
      {
        type: "shot",
        id: "sh-u",
        name: null,
        scene: reference("scene", "sc-u"),
        subjects: [],
        source: {
          start: { type: "moment", path: ["arrive"], passes: [], side: "at", offset: 0 },
          end: { type: "second", seconds: 2 },
        },
        solve: { type: "track" },
        clearance: { type: "refuse", radius: 0.1 },
      } as IMember,
      {
        type: "sequence",
        id: "unreached-seq",
        name: null,
        rate: { numerator: 24, denominator: 1 },
        entries: [
          { type: "play", id: "p-u", shot: reference("shot", "sh-u"), trim: null, playbackRate: 1, transition: null },
        ],
      } as IMember,
    ];
    const unreachedReq = {
      run: (_site: unknown, read: (ctx: unknown) => unknown) =>
        read({
          index: () => [],
          member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
            const found = scope.length ? undefined : unreachedMembers.find((m) => m.type === target && m.id === id);
            return found && { field: (name: string) => ({ value: (found as unknown as Record<string, unknown>)[name] }) };
          },
        }),
      staging: {
        compile() {
          ++unreachedCompiles;
          return { success: true, value: { motion: null, report: { statements: [] } } };
        },
        motion() {
          ++unreachedMotions;
          return {
            success: true,
            value: {
              interval: { start: 0, end: 2 },
              instants: [{ statement: { path: ["arrive"], passes: [] }, second: null }],
              events: [],
              bodies: [],
            },
          };
        },
        report() {
          ++unreachedReports;
          return {
            success: true,
            value: {
              statements: [
                { statement: { path: ["arrive"], passes: [] }, answers: [{ outcome: { type: "blocked" } }] },
              ],
            },
          };
        },
      },
    } as unknown as IAutoMovieCompilerRequest;
    const unreachedRes = bindEdit(unreachedReq, "unreached-seq", { mode: "clock" });
    assert.ok(!unreachedRes.success);
    assert.equal(unreachedCompiles, 0);
    assert.equal(unreachedMotions, 1);
    assert.equal(unreachedReports, 1);
    assert.ok(unreachedRes.errors.some((e) => e.reason.includes("blocked")));
  });

  test("usable partial sequence projection binds edit alongside admission findings instead of leaking raw sequence", (): void => {
    const { request } = sceneInputs(1, 1);
    const wrapped = {
      ...request,
      run: (site: { readonly selection?: { readonly target?: string } }, read: (ctx: unknown) => unknown) => {
        const res = request.run(site as Parameters<IAutoMovieCompilerRequest["run"]>[0], read as Parameters<IAutoMovieCompilerRequest["run"]>[1]);
        if (site.selection?.target === "sequence" && res.success) {
          return {
            success: false,
            value: res.value,
            errors: [{
              domain: "compiler",
              producer: "compiler.stage",
              kind: "edit",
              severity: "error",
              path: "$input.entries[1].id",
              segments: ["entries", 1, "id"],
              sources: [],
              iterations: [],
              value: "shot0.0",
              expected: "A unique entry id",
              reason: "Repeated entry id in inline sequence.",
              fix: "Give each entry a distinct id.",
            }],
          };
        }
        return res;
      },
    } as unknown as IAutoMovieCompilerRequest;
    const bound = bindEdit(wrapped, "film", { mode: "clock" });
    assert.ok(!bound.success && bound.value !== null);
    assert.equal(bound.value.edit.display.entries.length, 1);
    assert.ok(bound.errors.some((e) => e.reason.includes("Repeated entry id")));
  });

  test("continuation chain visits each predecessor once across N chained scenes (#7883)", (): void => {
    for (const count of [8, 16]) {
      let continuesReads: number = 0;
      const members: IMember[] = [];
      const entries: object[] = [];
      const motions: IAutoMovieStagedMotion[] = [];
      for (let scene: number = 0; scene < count; ++scene) {
        motions.push({ interval: { start: 0, end: 5 }, instants: [], events: [], bodies: [] } as unknown as IAutoMovieStagedMotion);
        members.push(
          { type: "staging", id: act(scene), bodies: [], tolerance: { distance: 0.01, angle: 0.1, time: 0.001 } } as IMember,
          {
            type: "scene",
            id: `scene${scene}`,
            name: null,
            staging: reference("staging", act(scene)),
            environment: null,
            continues: scene === 0
              ? undefined
              : { scene: reference("scene", `scene${scene - 1}`), at: { type: "second", seconds: 1 } },
          } as IMember,
          {
            type: "shot",
            id: `shot${scene}.0`,
            name: null,
            scene: reference("scene", `scene${scene}`),
            subjects: [],
            source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 2 } },
            solve: { type: "continuous" },
            clearance: { type: "refuse", radius: 0.1 },
          } as IMember,
        );
        entries.push({
          type: "play",
          id: `play-${scene}`,
          shot: reference("shot", `shot${scene}.0`),
          trim: { type: "seconds", start: 0, duration: 2 },
          playbackRate: 1,
          transition: null,
        });
      }
      members.push({ type: "sequence", id: "film", name: null, rate: { numerator: 24, denominator: 1 }, entries } as IMember);
      const asked: IAutoMovieCompilerStaging.IRequest[] = [];
      const context = {
        index: () => [],
        member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
          const found = scope.length ? undefined : members.find((item) => item.type === target && item.id === id);
          return found && {
            field: (name: string) => {
              if (target === "scene" && name === "continues") ++continuesReads;
              return { value: (found as unknown as Record<string, unknown>)[name] };
            },
          };
        },
      };
      const request = {
        run: (_site: unknown, read: (ctx: unknown) => unknown) => read(context),
        staging: {
          compile(input: IAutoMovieCompilerStaging.IRequest) {
            asked.push(input);
            const { id } = input.staging as IMember;
            const motion = motions.find((_, scene) => act(scene) === id);
            return { success: true, value: { motion, report: { statements: [] } } };
          },
        },
      } as unknown as IAutoMovieCompilerRequest;

      const bound = bindEdit(request, "film", { mode: "full" });
      assert.ok(bound.success);
      assert.equal(bound.value.bindings.size, count);
      // Exactly N continues reads (8/16 instead of 36/136) and N staging starts.
      assert.equal(continuesReads, count);
      assert.equal(asked.length, count);
      // Count unique linked predecessor nodes created across the chain: exactly N - 1 links.
      const seenLinks: Set<IBinding.IEarlierNode> = new Set();
      for (const entry of bound.value.bindings.values()) {
        for (
          let cur: IBinding.IEarlierNode | null | undefined = entry.chain;
          cur && cur.earlier !== null;
          cur = cur.earlier
        )
          seenLinks.add(cur);
      }
      assert.equal(seenLinks.size, count - 1);
      // Verify chain integrity: every scene continues from the prior scene's exact motion at 1 s.
      assert.equal(asked[0]!.continues, undefined);
      for (let i: number = 1; i < count; ++i) {
        assert.equal(asked[i]!.continues!.motion, motions[i - 1]);
        assert.equal(asked[i]!.continues!.second, 1);
      }
    }

    // Ring & missing-predecessor controls still emit exact per-shot findings and read continues once per scene.
    let ringReads: number = 0;
    const ringMembers: IMember[] = [
      { type: "staging", id: "st0", bodies: [], tolerance: { distance: 0.01, angle: 0.1, time: 0.001 } } as IMember,
      { type: "scene", id: "a", name: null, staging: reference("staging", "st0"), environment: null, continues: { scene: reference("scene", "b"), at: { type: "second", seconds: 1 } } } as IMember,
      { type: "scene", id: "b", name: null, staging: reference("staging", "st0"), environment: null, continues: { scene: reference("scene", "a"), at: { type: "second", seconds: 1 } } } as IMember,
      { type: "shot", id: "sa", name: null, scene: reference("scene", "a"), subjects: [], source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 2 } }, solve: { type: "continuous" }, clearance: { type: "refuse", radius: 0.1 } } as IMember,
      { type: "shot", id: "sb", name: null, scene: reference("scene", "b"), subjects: [], source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 2 } }, solve: { type: "continuous" }, clearance: { type: "refuse", radius: 0.1 } } as IMember,
      { type: "sequence", id: "ring", name: null, rate: { numerator: 24, denominator: 1 }, entries: [
        { type: "play", id: "pa", shot: reference("shot", "sa"), trim: null, playbackRate: 1, transition: null },
        { type: "play", id: "pb", shot: reference("shot", "sb"), trim: null, playbackRate: 1, transition: null },
      ] } as IMember,
    ];
    const ringReq = {
      run: (_site: unknown, read: (ctx: unknown) => unknown) => read({
        index: () => [],
        member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
          const found = scope.length ? undefined : ringMembers.find((m) => m.type === target && m.id === id);
          return found && {
            field: (name: string) => {
              if (target === "scene" && name === "continues") ++ringReads;
              return { value: (found as unknown as Record<string, unknown>)[name] };
            },
          };
        },
      }),
      staging: {
        compile() {
          return { success: true, value: { motion: { interval: { start: 0, end: 2 }, instants: [], events: [], bodies: [] }, report: { statements: [] } } };
        },
      },
    } as unknown as IAutoMovieCompilerRequest;
    const ringRes = bindEdit(ringReq, "ring", { mode: "full" });
    assert.ok(!ringRes.success && ringRes.value !== null);
    assert.equal(ringReads, 2);
    assert.deepEqual(ringRes.errors.map((e) => [e.segments, e.value]), [
      [["entries", 0, "shot", "scene", "continues", "scene", "continues", "scene"], "a"],
      [["entries", 1, "shot", "scene", "continues", "scene", "continues", "scene"], "b"],
    ]);
  });

  test("shares projected staging bodies once per resolved staging and environment across N shots (#8753)", (): void => {
    for (const count of [8, 16]) {
      let bodyRowVisits: number = 0;
      let playLookups: number = 0;
      const bodies = Array.from({ length: count }, (_, i) => {
        const row = { id: `body-${i}`, rig: reference("model", `model-${i}`), replaces: null };
        return new Proxy(row, {
          get(target, prop, receiver) {
            if (prop === "id") ++bodyRowVisits;
            return Reflect.get(target, prop, receiver);
          },
        });
      });
      const members: IMember[] = [
        { type: "environment", id: "env-a" },
        { type: "environment", id: "env-b" },
        { type: "staging", id: "st-shared", bodies, tolerance: { distance: 0.01, angle: 0.1, time: 0.001 } } as IMember,
        { type: "scene", id: "sc-a", name: null, staging: reference("staging", "st-shared"), environment: reference("environment", "env-a") } as IMember,
        { type: "scene", id: "sc-b", name: null, staging: reference("staging", "st-shared"), environment: reference("environment", "env-b") } as IMember,
      ];
      const entries: object[] = [];
      for (let i: number = 0; i < count; ++i) {
        members.push({
          type: "shot",
          id: `shot-${i}`,
          name: null,
          scene: reference("scene", "sc-a"),
          subjects: [],
          source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 2 } },
          solve: { type: "continuous" },
          clearance: { type: "refuse", radius: 0.1 },
          lens: { focalLength: 35 + i, sensorWidth: 36 },
        } as IMember);
        entries.push({
          type: "play",
          id: `play-${i}`,
          shot: reference("shot", `shot-${i}`),
          trim: { type: "seconds", start: 0, duration: 2 },
          playbackRate: 1,
          transition: null,
        });
      }
      members.push({ type: "sequence", id: "seq-shared", name: null, rate: { numerator: 24, denominator: 1 }, entries } as IMember);
      members.push({
        type: "sequence",
        id: "seq-two-envs",
        name: null,
        rate: { numerator: 24, denominator: 1 },
        entries: [
          { type: "play", id: "p0", shot: reference("shot", "shot-0"), trim: null, playbackRate: 1, transition: null },
          { type: "play", id: "p1", shot: reference("shot", "shot-b"), trim: null, playbackRate: 1, transition: null },
        ],
      } as IMember);
      members.push({
        type: "shot",
        id: "shot-b",
        name: null,
        scene: reference("scene", "sc-b"),
        subjects: [],
        source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 2 } },
        solve: { type: "continuous" },
        clearance: { type: "refuse", radius: 0.1 },
      } as IMember);

      let compiles: number = 0;
      const request = {
        run: (_site: unknown, read: (ctx: unknown) => unknown) => read({
          index: () => [],
          member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
            const found = scope.length ? undefined : members.find((m) => m.type === target && m.id === id);
            if (target === "shot" && found !== undefined) ++playLookups;
            return found && { field: (name: string) => ({ value: (found as unknown as Record<string, unknown>)[name] }) };
          },
        }),
        staging: {
          compile() {
            ++compiles;
            return { success: true, value: { motion: { interval: { start: 0, end: 2 }, instants: [], events: [], bodies: [] }, report: { statements: [] } } };
          },
        },
      } as unknown as IAutoMovieCompilerRequest;

      const full = bindEdit(request, "seq-shared", { mode: "full" });
      assert.ok(full.success);
      assert.equal(full.value.bindings.size, count);
      assert.equal(compiles, 1);
      assert.equal(playLookups, count);
      // Exactly N body row visits (8/16 instead of 64/256) in full mode, while per-shot lens stays distinct!
      assert.equal(bodyRowVisits, count);
      for (let i: number = 0; i < count; ++i) {
        const boundEntry: IBinding = full.value.bindings.get(`play-${i}`)!;
        assert.equal(boundEntry.models.length, count);
        assert.equal(boundEntry.shot.lens.focalLength, 35 + i);
      }

      // Clock mode visits zero body rows.
      bodyRowVisits = 0;
      const clock = bindEdit(request, "seq-shared", { mode: "clock" });
      assert.ok(clock.success);
      assert.equal(bodyRowVisits, 0);

      // Different environments produce two separate projections (2 * N body row visits).
      bodyRowVisits = 0;
      const twoEnvs = bindEdit(request, "seq-two-envs", { mode: "full" });
      assert.ok(twoEnvs.success);
      assert.equal(bodyRowVisits, 2 * count);
    }
  });
});
