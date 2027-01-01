import { AutoMovieFilmOperations } from "@automovie/film";
import { AutoMovieKinematicsMotionPlaying, AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
  IAutoMoviePartLeaf,
  IAutoMoviePartSpace,
  IAutoMovieProductionReader,
  IAutoMovieSequence,
  IAutoMovieShot,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "./AutoMovieCompiler";
import { cubeModel } from "./internal/test/saloonRooms";

const STILL = { x: 0, y: 0, z: 0, w: 1 } as const;
const ORIGIN = { position: { x: 0, y: 0, z: 0 }, rotation: STILL } as const;
const FINISH = { color: "#888888" } as const;
const AT = (x: number, y = 0, z = 0) => ({ xyz: [x, y, z], xyzw: [0, 0, 0, 1] }) as const;

const leafBox: IAutoMoviePartLeaf = {
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.4, height: 0.4, depth: 0.4 },
    color: "#8a7a68",
    roughness: 0.5,
    weight: { type: "measured", kg: 5 },
  },
  ports: { mount: { frame: AT(0, -0.2, 0), accepts: "base" } },
  sites: {
    top: { frame: AT(0, 0.2, 0), surface: { type: "rectangle", width: 0.4, depth: 0.4 } },
    foot: { frame: AT(0, -0.2, 0), surface: { type: "point" } },
  },
};

const mass = (
  id: string,
  x: number,
  when?: IAutoMovieEnvironmentEntry["when"],
  size = 0.4,
): IAutoMovieEnvironmentEntry => ({
  type: "place",
  id,
  ...(when === undefined ? {} : { when }),
  place: { offset: { x, y: 0, z: 0 } },
  content: {
    type: "mass",
    height: 0.4,
    finish: FINISH,
    outline: { type: "rectangle", x: -size / 2, z: -size / 2, width: size, depth: size },
  },
});

function envBody(id: string, envId: string): IAutoMovieStaging["bodies"][number] {
  return {
    id,
    fixed: true,
    rig: { type: "reference", target: "environment", id: envId },
    start: { in: { type: "world" }, place: ORIGIN },
  };
}

function partBody(
  id: string,
  modelId: string,
  replaces?: NonNullable<IAutoMovieStaging["bodies"][number]["replaces"]>,
  start?: NonNullable<IAutoMovieStaging["bodies"][number]["start"]>,
): IAutoMovieStaging["bodies"][number] {
  return {
    id,
    fixed: true,
    rig: { type: "reference", target: "part-model", id: modelId },
    ...(start === undefined ? {} : { start }),
    ...(replaces === undefined ? {} : { replaces }),
  };
}

function staging(
  id: string,
  bodies: IAutoMovieStaging["bodies"],
  statements: IAutoMovieStaging["statements"] = [],
  endSecond = 2,
): IAutoMovieStaging {
  return {
    type: "staging",
    id,
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    end: { type: "instant", id: "stop" },
    bodies,
    statements: [
      ...statements,
      { type: "instant", id: "stop", at: { type: "second", second: endSecond } },
    ],
  };
}

function shot(
  id: string,
  stagingId: string,
  envId: string,
  start = 0,
  end = 2,
): IAutoMovieShot {
  return {
    type: "shot",
    id,
    name: null,
    scene: {
      type: "scene",
      id: `scene-${id}`,
      name: null,
      staging: { type: "reference", target: "staging", id: stagingId },
      environment: { type: "reference", target: "environment", id: envId },
    },
    source: { start: { type: "second", seconds: start }, end: { type: "second", seconds: end } },
    subjects: [],
    placement: { type: "fixed", frame: { position: { x: 0, y: 2, z: 8 }, rotation: STILL } },
    solve: { type: "track" },
    lens: { focalLength: 35, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
    focus: { type: "distance", metres: 8 },
    exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
    clearance: { type: "refuse", radius: 0.1 },
    lightSet: null,
  };
}

function sequence(
  id: string,
  plays: readonly { readonly id: string; readonly shot: IAutoMovieShot; readonly duration: number }[],
): IAutoMovieSequence {
  return {
    type: "sequence",
    id,
    name: null,
    rate: { numerator: 24, denominator: 1 },
    entries: plays.map(({ id: playId, shot: entryShot, duration }) => ({
      type: "play" as const,
      id: playId,
      shot: entryShot,
      playbackRate: 1,
      trim: { type: "seconds" as const, start: 0, duration },
      transition: null,
    })),
  };
}

const moodEnv: IAutoMovieEnvironmentDeclaration = {
  type: "environment",
  id: "room",
  axes: { mood: ["day", "night"] },
  choices: { mood: "day" },
  entries: [
    mass("day", 0, { axis: "mood", option: "day" }),
    mass("night", 2, { axis: "mood", option: "night" }),
  ],
};

const doorEnv: IAutoMovieEnvironmentDeclaration = {
  type: "environment",
  id: "hall",
  axes: { door: ["left", "right"] },
  choices: { door: "left" },
  entries: [
    mass("door", 0, { axis: "door", option: "left" }),
    mass("door", 2, { axis: "door", option: "right" }),
    mass("sibling", 4),
  ],
};

const oneDoorEnv: IAutoMovieEnvironmentDeclaration = {
  type: "environment",
  id: "hall",
  entries: [mass("door", 0), mass("sibling", 4)],
};

const repeatedCell = (doorX = 0, width = 0.4): IAutoMoviePartSpace => ({
  type: "space",
  id: "unit",
  places: [
    {
      name: "door",
      frame: AT(doorX),
      use: { part: { ...leafBox, element: { ...leafBox.element, shape: { type: "box", width, height: 0.4, depth: 0.4 } } } },
    },
    { name: "sibling", frame: AT(4), use: { part: leafBox } },
  ],
});

const repeatedEnv = (nearDoorX = 0, nearWidth = 0.4): IAutoMovieEnvironmentDeclaration => ({
  type: "environment",
  id: "hotel",
  entries: [],
  space: {
    type: "space",
    id: "building",
    places: [],
    children: [{
      name: "wing",
      space: repeatedCell(),
      repeat: {
        keys: ["near", "far"],
        relation: { type: "chain", step: AT(10) },
        byKey: { near: { space: repeatedCell(nearDoorX, nearWidth) } },
      },
    }],
  },
});

function playView(
  reader: IAutoMovieProductionReader,
  second: number,
  side?: "left" | "right",
) {
  const result = side === undefined ? reader.read(second) : reader.present(second, side);
  assert.ok(result.success && result.value.picture.type === "play",
    JSON.stringify(result.success ? [] : result.errors));
  return result.value.picture.view;
}

function bodyX(view: ReturnType<typeof playView>, index: number): number {
  const state = view.staged.sample.bodies[index];
  assert.ok(state !== undefined && state.type === "present");
  return AutoMovieKinematicsStagedSampling.linkFrame(state, 0).position.x;
}

function motionX(
  motion: Parameters<typeof AutoMovieKinematicsMotionPlaying.prepare>[0]["motion"],
  index: number,
  second: number,
): number {
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(player.success, JSON.stringify(player.success ? [] : player.errors));
  const state = player.value.read({ second, side: "right", rates: false }).bodies[index];
  assert.ok(state?.type === "present", JSON.stringify(state));
  return state.frames[0]!;
}

test("Film reads a state set at staging start, continuation, delayed spans and an interior cut", () => {
  using compiler = new AutoMovieCompiler();
  const startStage = staging("start", [envBody("room", "room")], [
    { type: "instant", id: "begin", at: { type: "second", second: 0 } },
    { type: "set", id: "change", occurrence: ["room"], axis: "mood", to: "night", at: { type: "instant", id: "begin" } },
  ]);
  const first = sequence("first", [{ id: "p1", shot: shot("s1", "start", "room"), duration: 2 }]);
  assert.ok(compiler.replace([moodEnv, startStage, first]).success);
  const compiled = compiler.staging.compile({ staging: "start" });
  assert.ok(compiled.success, JSON.stringify(compiled.success ? [] : compiled.errors));
  assert.equal(compiled.value.motion.environmentStates?.[0]?.choices['["room"]']?.mood, "night");
  const film = compiler.film.prepare("first");
  assert.ok(film.success, JSON.stringify(film.success ? [] : film.errors));
  const at0 = playView(film.value, 0);
  assert.ok(at0.environment?.placements.some(({ path }) => path[0] === "night"));
  assert.ok(!at0.environment?.placements.some(({ path }) => path[0] === "day"));
  assert.equal(film.value.present(0, "left").success, false);
  assert.ok(playView(film.value, 0, "right").environment?.placements.some(({ path }) => path[0] === "night"));
  assert.equal(at0.environmentChanges, true);

  const delayedStage = staging("delayed", [envBody("room", "room")], [
    { type: "instant", id: "cue", at: { type: "second", second: 1 } },
    { type: "set", id: "change", occurrence: ["room"], axis: "mood", to: "night", at: { type: "instant", id: "cue" } },
  ]);
  const delayed = sequence("delayed-film", [{ id: "p1", shot: shot("s1", "delayed", "room"), duration: 2 }]);
  assert.ok(compiler.replace([moodEnv, delayedStage, delayed]).success);
  const delayedFilm = compiler.film.prepare("delayed-film");
  assert.ok(delayedFilm.success, JSON.stringify(delayedFilm.success ? [] : delayedFilm.errors));
  assert.ok(playView(delayedFilm.value, 0.5).environment?.placements.some(({ path }) => path[0] === "day"));
  assert.ok(playView(delayedFilm.value, 1, "left").environment?.placements.some(({ path }) => path[0] === "day"));
  assert.ok(playView(delayedFilm.value, 1, "right").environment?.placements.some(({ path }) => path[0] === "night"));
  assert.ok(playView(delayedFilm.value, 0.5).environment?.placements.some(({ path }) => path[0] === "day"));

  const cutStage = staging("cut", [envBody("room", "room")], [
    { type: "instant", id: "cue", at: { type: "second", second: 1 } },
    { type: "set", id: "change", occurrence: ["room"], axis: "mood", to: "night", at: { type: "instant", id: "cue" } },
  ]);
  const cutFilm = sequence("cut-film", [
    { id: "p1", shot: shot("s1", "cut", "room", 0, 1), duration: 1 },
    { id: "p2", shot: shot("s2", "cut", "room", 1, 2), duration: 1 },
  ]);
  assert.ok(compiler.replace([moodEnv, cutStage, cutFilm]).success);
  const cut = compiler.film.prepare("cut-film");
  assert.ok(cut.success, JSON.stringify(cut.success ? [] : cut.errors));
  assert.ok(playView(cut.value, 1, "left").environment?.placements.some(({ path }) => path[0] === "day"));
  assert.ok(playView(cut.value, 1, "right").environment?.placements.some(({ path }) => path[0] === "night"));

  const continuationStage = staging("next", [envBody("room", "room")]);
  const firstScene = {
    type: "scene" as const,
    id: "scene-start",
    name: null,
    staging: { type: "reference" as const, target: "staging" as const, id: "start" },
    environment: { type: "reference" as const, target: "environment" as const, id: "room" },
  };
  const continuationScene = {
    type: "scene" as const,
    id: "scene-next",
    name: null,
    staging: { type: "reference" as const, target: "staging" as const, id: "next" },
    environment: { type: "reference" as const, target: "environment" as const, id: "room" },
    continues: { scene: { type: "reference" as const, target: "scene" as const, id: "scene-start" }, at: { type: "second" as const, seconds: 2 } },
  };
  const continuationShot = { ...shot("s2", "next", "room"), scene: { type: "reference" as const, target: "scene" as const, id: "scene-next" } };
  const continuation = sequence("continuation", [{ id: "p2", shot: continuationShot, duration: 2 }]);
  assert.ok(compiler.replace([moodEnv, startStage, continuationStage, firstScene, continuationScene, continuationShot, continuation]).success);
  const continued = compiler.staging.compile({
    staging: "next",
    continues: { motion: compiled.value.motion, second: compiled.value.motion.interval.end },
  });
  assert.ok(continued.success, JSON.stringify(continued.success ? [] : continued.errors));
  assert.equal(continued.value.motion.environmentStates?.[0]?.choices['["room"]']?.mood, "night");
  const continuationFilm = compiler.film.prepare("continuation");
  assert.ok(continuationFilm.success, JSON.stringify(continuationFilm.success ? [] : continuationFilm.errors));
  assert.ok(playView(continuationFilm.value, 0).environment?.placements.some(({ path }) => path[0] === "night"));
});

test("Film reports no timed environment change for an unknown occurrence and keeps base beside findings", () => {
  using compiler = new AutoMovieCompiler();
  const unknownStage = staging("unknown", [envBody("room", "room")], [
    { type: "instant", id: "cue", at: { type: "second", second: 0.5 } },
    { type: "set", id: "bad", occurrence: ["missing"], axis: "mood", to: "night", at: { type: "instant", id: "cue" } },
  ]);
  const filmSeq = sequence("unknown-film", [{ id: "p1", shot: shot("s1", "unknown", "room"), duration: 2 }]);
  assert.ok(compiler.replace([moodEnv, unknownStage, filmSeq]).success);
  const compiled = compiler.staging.compile({ staging: "unknown" });
  assert.equal(compiled.success, false);
  assert.ok(compiled.errors.some(({ kind, value }) => kind === "reference" && value === "bad"));
  const prepared = compiler.film.prepare("unknown-film");
  assert.ok(prepared.success, JSON.stringify(prepared.success ? [] : prepared.errors));
  const view = playView(prepared.value, 1);
  assert.equal(view.environmentChanges, false);
  assert.ok(view.environment?.placements.some(({ path }) => path[0] === "day"));
  assert.ok(!view.environment?.placements.some(({ path }) => path[0] === "night"));
});

test("Film reports several-ground state choices explicitly and excludes alias roots", () => {
  using compiler = new AutoMovieCompiler();
  const twoGrounds = staging("two-grounds", [envBody("g1", "room"), envBody("g2", "room")], [
    { type: "instant", id: "cue", at: { type: "second", second: 0.5 } },
    { type: "set", id: "change", occurrence: ["g1"], axis: "mood", to: "night", at: { type: "instant", id: "cue" } },
  ]);
  const filmSeq = sequence("two-film", [{ id: "p1", shot: shot("s1", "two-grounds", "room"), duration: 2 }]);
  assert.ok(compiler.replace([moodEnv, twoGrounds, filmSeq]).success);
  const compiled = compiler.staging.compile({ staging: "two-grounds" });
  assert.ok(compiled.success, JSON.stringify(compiled.success ? [] : compiled.errors));
  assert.equal(compiled.value.motion.environmentStates?.[1]?.choices['["g1"]']?.mood, "night");
  const prepared = compiler.film.prepare("two-film");
  assert.ok(prepared.success, JSON.stringify(prepared.success ? [] : prepared.errors));
  const view = playView(prepared.value, 1);
  assert.ok(view.environment?.placements.some(({ path }) => path[0] === "day"));
  const issues = (prepared.warnings ?? []).filter(({ producer, kind }) => producer === "film.prepare" && kind === "edit");
  assert.equal(issues.length, 1);
  assert.equal(issues[0]!.value, '["g1"]');
  assert.match(issues[0]!.reason, /g1.*g2/u);

  const aliasStage = staging("alias", [envBody("g1", "room"), envBody("g2", "room")], [
    { type: "instant", id: "cue", at: { type: "second", second: 0.5 } },
    { type: "set", id: "alias", occurrence: ["room"], axis: "mood", to: "night", at: { type: "instant", id: "cue" } },
  ]);
  assert.ok(compiler.replace([moodEnv, aliasStage]).success);
  const alias = compiler.staging.compile({ staging: "alias" });
  assert.equal(alias.success, false);
  assert.ok(alias.errors.some(({ kind, reason }) => kind === "ambiguous" && reason.includes("2 environment bodies")));

  const singleStage = staging("single", [envBody("g1", "room")], [
    { type: "instant", id: "cue", at: { type: "second", second: 0.5 } },
    { type: "set", id: "change", occurrence: ["g1"], axis: "mood", to: "night", at: { type: "instant", id: "cue" } },
  ]);
  const singleSeq = sequence("single-film", [{ id: "p1", shot: shot("s1", "single", "room"), duration: 2 }]);
  assert.ok(compiler.replace([moodEnv, singleStage, singleSeq]).success);
  const singleFilm = compiler.film.prepare("single-film");
  assert.ok(singleFilm.success, JSON.stringify(singleFilm.success ? [] : singleFilm.errors));
  assert.ok(playView(singleFilm.value, 1).environment?.placements.some(({ path }) => path[0] === "night"));
  const singleFindings = singleFilm.warnings ?? [];
  assert.equal(singleFindings.filter((finding) => finding.producer === "film.prepare" && finding.kind === "edit").length, 0);
});

test("a moved conditional placement supplies the replacement default start and keeps explicit starts", () => {
  using compiler = new AutoMovieCompiler();
  const model = cubeModel("door-body", 0.4);
  const base = compiler.environment.compile(doorEnv).value!;
  const door = base.placements.find(({ path }) => path[0] === "door")!;
  const sibling = base.placements.find(({ path }) => path[0] === "sibling")!;
  const moved = staging("moved", [
    envBody("hall", "hall"),
    partBody("door-body", "door-body", { path: door.path, iterations: door.iterations }),
  ], [
    { type: "instant", id: "begin", at: { type: "second", second: 0 } },
    { type: "set", id: "change", occurrence: ["hall"], axis: "door", to: "right", at: { type: "instant", id: "begin" } },
  ]);
  const seq = sequence("moved-film", [{ id: "p1", shot: shot("s1", "moved", "hall"), duration: 2 }]);
  assert.ok(compiler.replace([model, doorEnv, moved, seq]).success);
  const compiled = compiler.staging.compile({ staging: "moved" });
  assert.ok(compiled.success, JSON.stringify(compiled.success ? [] : compiled.errors));
  const film = compiler.film.prepare("moved-film");
  assert.ok(film.success, JSON.stringify(film.success ? [] : film.errors));
  const view = playView(film.value, 0);
  assert.ok(Math.abs(bodyX(view, 1) - 2) < 1e-9, String(bodyX(view, 1)));
  assert.deepEqual(view.draws.map(({ placement }) => placement), [sibling.id]);
  assert.ok(view.environment?.placements.some(({ path, frame }) => path[0] === "door" && Math.abs(frame.position.x - 2) < 1e-9));
  assert.ok(view.staged.sample.bodies[1]?.type === "present");

  const explicit = staging("explicit", [
    envBody("hall", "hall"),
    partBody("door-body", "door-body", { path: door.path, iterations: door.iterations },
      { in: { type: "world" }, place: { position: { x: 7, y: 0, z: 0 }, rotation: STILL } }),
  ], [
    { type: "instant", id: "begin", at: { type: "second", second: 0 } },
    { type: "set", id: "change", occurrence: ["hall"], axis: "door", to: "right", at: { type: "instant", id: "begin" } },
  ]);
  const explicitSeq = sequence("explicit-film", [{ id: "p1", shot: shot("s1", "explicit", "hall"), duration: 2 }]);
  assert.ok(compiler.replace([model, doorEnv, explicit, explicitSeq]).success);
  const explicitCompiled = compiler.staging.compile({ staging: "explicit" });
  assert.ok(explicitCompiled.success, JSON.stringify(explicitCompiled.success ? [] : explicitCompiled.errors));
  const explicitFilm = compiler.film.prepare("explicit-film");
  assert.ok(explicitFilm.success, JSON.stringify(explicitFilm.success ? [] : explicitFilm.errors));
  assert.ok(Math.abs(bodyX(playView(explicitFilm.value, 0), 1) - 7) < 1e-9);
});

test("adding and removing a replacement preserves the independent body's authored start", () => {
  const model = cubeModel("door-body", 0.4);
  const hall = { ...oneDoorEnv, entries: [mass("door", 3), mass("sibling", 4)] };
  const run = (compiler: AutoMovieCompiler, replacing: boolean) => {
    const stage = staging("toggle", [
      envBody("hall", "hall"),
      partBody("door-body", "door-body",
        replacing ? { path: ["door", "facade"], iterations: [] } : undefined,
        replacing ? undefined : { in: { type: "world" }, place: { position: { x: 7, y: 0, z: 0 }, rotation: STILL } }),
    ]);
    assert.ok(compiler.replace([model, hall, stage]).success);
    const result = compiler.staging.motion({ staging: stage.id });
    assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
    assert.deepEqual(result.value.replacements?.map(({ body, path, iterations }) => [body, path, iterations]),
      replacing ? [["door-body", ["door", "facade"], []]] : undefined);
    for (const second of [1, 0, 1])
      assert.ok(Math.abs(motionX(result.value, 1, second) - (replacing ? 3 : 7)) < 1e-9);
    return result;
  };
  using retained = new AutoMovieCompiler();
  const first = run(retained, false);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(run(retained, true), run(fresh, true));
  assert.deepEqual(run(retained, false), first);

  // The entry owns the facade but is not itself the placement.
  const shorthand = staging("toggle", [
    envBody("hall", "hall"),
    partBody("door-body", "door-body", { path: ["door"], iterations: [] }),
  ]);
  assert.ok(retained.replace([model, hall, shorthand]).success);
  const refused = retained.staging.motion({ staging: shorthand.id });
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors.filter(({ segments }) => segments.includes("replaces"))
    .map(({ kind, segments, value }) => [kind, segments, value]), [
    ["reference", ["bodies", 1, "replaces", "path"], JSON.stringify([["door"], []])],
  ]);
  assert.deepEqual(run(retained, false), first);
});

test("a declaration edit moves the replacement default start and rest identity fresh and retained", () => {
  const model = cubeModel("door-body", 0.4);
  const request = (doorX: number): IAutoMovieEnvironmentDeclaration => ({
    ...oneDoorEnv,
    entries: [mass("door", doorX), mass("sibling", 4)],
  });
  const run = (compiler: AutoMovieCompiler, doorX: number) => {
    const env = request(doorX);
    const base = compiler.environment.compile(env).value!;
    const door = base.placements.find(({ path }) => path[0] === "door")!;
    const sibling = base.placements.find(({ path }) => path[0] === "sibling")!;
    const stage = staging("edit", [
      envBody("hall", "hall"),
      partBody("door-body", "door-body", { path: door.path, iterations: door.iterations }),
    ]);
    const seq = sequence("edit-film", [{ id: "p1", shot: shot("s1", "edit", "hall"), duration: 2 }]);
    assert.ok(compiler.replace([model, env, stage, seq]).success);
    const compiled = compiler.staging.compile({ staging: "edit" });
    assert.ok(compiled.success, JSON.stringify(compiled.success ? [] : compiled.errors));
    const film = compiler.film.prepare("edit-film");
    assert.ok(film.success, JSON.stringify(film.success ? [] : film.errors));
    const view = playView(film.value, 0);
    return {
      startX: bodyX(view, 1),
      doorX: view.environment!.placements.find(({ path }) => path[0] === "door")!.frame.position.x,
      draws: view.draws.map(({ placement }) => placement),
      siblingId: sibling.id,
    };
  };
  using retained = new AutoMovieCompiler();
  const first = run(retained, 0);
  assert.ok(Math.abs(first.startX) < 1e-9);
  assert.deepEqual(first.draws, [first.siblingId]);
  const edited = run(retained, 3);
  assert.ok(Math.abs(edited.startX - 3) < 1e-9);
  assert.ok(Math.abs(edited.doorX - 3) < 1e-9);
  assert.deepEqual(edited.draws, [edited.siblingId]);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(run(fresh, 3), edited);
  assert.deepEqual(run(retained, 0), first);
});

test("replacement claims report missing, ambiguous and duplicate findings in declaration order while valid siblings remain", () => {
  using compiler = new AutoMovieCompiler();
  const model = cubeModel("door-body", 0.4);
  const base = compiler.environment.compile(oneDoorEnv).value!;
  const door = base.placements.find(({ path }) => path[0] === "door")!;
  const sibling = base.placements.find(({ path }) => path[0] === "sibling")!;
  const stage = staging("claims", [
    envBody("hall", "hall"),
    partBody("missing", "door-body", { path: ["absent"], iterations: [] }),
    partBody("first", "door-body", { path: door.path, iterations: door.iterations }),
    partBody("duplicate", "door-body", { path: door.path, iterations: door.iterations }),
    partBody("sibling", "door-body", { path: sibling.path, iterations: sibling.iterations }),
  ]);
  assert.ok(compiler.replace([model, oneDoorEnv, stage]).success);
  const compiled = compiler.staging.compile({ staging: "claims" });
  assert.equal(compiled.success, false);
  const errors = compiled.errors.filter(({ segments }) => segments.includes("replaces"));
  assert.deepEqual(errors.map(({ kind, value }) => [kind, value]), [
    ["reference", JSON.stringify([["absent"], []])],
    ["conflict", JSON.stringify([door.path, door.iterations])],
  ]);
  assert.ok(compiled.value);
  assert.deepEqual(compiled.value.motion.replacements?.map(({ body }) => body), ["first", "sibling"]);
});

test("replacement claims resolve against active placement at takeover for appearance, disappearance, explicit starts and duplicates", () => {
  using compiler = new AutoMovieCompiler();
  const model = cubeModel("door-body", 0.4);
  const closedEnv: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "hall", axes: { gate: ["closed", "open"] }, choices: { gate: "closed" },
    entries: [
      mass("gate", 3, { axis: "gate", option: "open" }),
      mass("sibling", 4),
    ],
  };
  const openEnv: IAutoMovieEnvironmentDeclaration = { ...closedEnv, choices: { gate: "open" } };
  const openBase = compiler.environment.compile(openEnv).value!;
  const gate = openBase.placements.find(({ path }) => path[0] === "gate")!;
  const sibling = openBase.placements.find(({ path }) => path[0] === "sibling")!;

  const appearStage = staging("appear", [
    envBody("hall", "hall"),
    partBody("gate-body", "door-body", { path: gate.path, iterations: gate.iterations }),
  ], [
    { type: "instant", id: "begin", at: { type: "second", second: 0 } },
    { type: "set", id: "open", occurrence: ["hall"], axis: "gate", to: "open", at: { type: "instant", id: "begin" } },
  ]);
  const appearSeq = sequence("appear-film", [{ id: "p1", shot: shot("s1", "appear", "hall"), duration: 2 }]);
  assert.ok(compiler.replace([model, closedEnv, appearStage, appearSeq]).success);
  const appeared = compiler.staging.compile({ staging: "appear" });
  assert.ok(appeared.success, JSON.stringify(appeared.success ? [] : appeared.errors));
  assert.ok(appeared.value.motion.replacements?.some(({ body, path }) =>
    body === "gate-body" && path.join("/") === gate.path.join("/")));
  const appearFilm = compiler.film.prepare("appear-film");
  assert.ok(appearFilm.success, JSON.stringify(appearFilm.success ? [] : appearFilm.errors));
  const appearView = playView(appearFilm.value, 0);
  assert.ok(Math.abs(bodyX(appearView, 1) - 3) < 1e-9, String(bodyX(appearView, 1)));
  assert.ok(!appearView.draws.some(({ placement }) => placement === gate.id));
  assert.ok(appearView.draws.some(({ placement }) => placement === sibling.id));

  const explicitStage = staging("explicit-active", [
    envBody("hall", "hall"),
    partBody("gate-body", "door-body", { path: gate.path, iterations: gate.iterations },
      { in: { type: "world" }, place: { position: { x: 7, y: 0, z: 0 }, rotation: STILL } }),
  ], [
    { type: "instant", id: "begin", at: { type: "second", second: 0 } },
    { type: "set", id: "open", occurrence: ["hall"], axis: "gate", to: "open", at: { type: "instant", id: "begin" } },
  ]);
  const explicitSeq = sequence("explicit-active-film", [{ id: "p1", shot: shot("s1", "explicit-active", "hall"), duration: 2 }]);
  assert.ok(compiler.replace([model, closedEnv, explicitStage, explicitSeq]).success);
  const explicit = compiler.staging.compile({ staging: "explicit-active" });
  assert.ok(explicit.success, JSON.stringify(explicit.success ? [] : explicit.errors));
  const explicitFilm = compiler.film.prepare("explicit-active-film");
  assert.ok(explicitFilm.success, JSON.stringify(explicitFilm.success ? [] : explicitFilm.errors));
  assert.ok(Math.abs(bodyX(playView(explicitFilm.value, 0), 1) - 7) < 1e-9);

  const disappearStage = staging("disappear", [
    envBody("hall", "hall"),
    partBody("gate-body", "door-body", { path: gate.path, iterations: gate.iterations },
      { in: { type: "world" }, place: { position: { x: 7, y: 0, z: 0 }, rotation: STILL } }),
  ], [
    { type: "instant", id: "begin", at: { type: "second", second: 0 } },
    { type: "set", id: "close", occurrence: ["hall"], axis: "gate", to: "closed", at: { type: "instant", id: "begin" } },
  ]);
  const disappearSeq = sequence("disappear-film", [{ id: "p1", shot: shot("s1", "disappear", "hall"), duration: 2 }]);
  assert.ok(compiler.replace([model, openEnv, disappearStage, disappearSeq]).success);
  const disappeared = compiler.staging.compile({ staging: "disappear" });
  assert.equal(disappeared.success, false);
  assert.ok(disappeared.errors.some(({ segments, reason }) =>
    segments.includes("replaces") && reason.includes("No active placement")), JSON.stringify(disappeared.errors));
  assert.ok(disappeared.value);
  assert.ok(!(disappeared.value.motion.replacements ?? []).some(({ body }) => body === "gate-body"));
  const disappearFilm = compiler.film.prepare("disappear-film");
  assert.ok(disappearFilm.success, JSON.stringify(disappearFilm.success ? [] : disappearFilm.errors));
  const disappearView = playView(disappearFilm.value, 0);
  assert.ok(Math.abs(bodyX(disappearView, 1) - 7) < 1e-9);
  assert.ok(disappearView.draws.some(({ placement }) => placement === sibling.id));

  const duplicateStage = staging("duplicates", [
    envBody("hall", "hall"),
    partBody("first-body", "door-body", { path: gate.path, iterations: gate.iterations }),
    partBody("second-body", "door-body", { path: gate.path, iterations: gate.iterations }),
  ], [
    { type: "instant", id: "begin", at: { type: "second", second: 0 } },
    { type: "set", id: "open", occurrence: ["hall"], axis: "gate", to: "open", at: { type: "instant", id: "begin" } },
  ]);
  assert.ok(compiler.replace([model, closedEnv, duplicateStage]).success);
  const duplicates = compiler.staging.compile({ staging: "duplicates" });
  assert.equal(duplicates.success, false);
  assert.ok(duplicates.errors.some(({ segments, kind }) =>
    segments.includes("replaces") && kind === "conflict"), JSON.stringify(duplicates.errors));
  assert.ok(duplicates.value);
  assert.deepEqual(duplicates.value.motion.replacements?.map(({ body }) => body), ["first-body"]);
});

test("a timed replacement removes its resting draw exactly once and restores on reverse seek", () => {
  using compiler = new AutoMovieCompiler();
  const model = cubeModel("door-body", 0.4);
  const rest = compiler.environment.compile(requestEnv()).value!;
  const door = rest.placements.find(({ path }) => path.join("/") === "wing/near/door")!;
  const sibling = rest.placements.find(({ path }) => path.join("/") === "wing/far/door")!;
  const stage = staging("timed", [
    envBody("hotel", "hotel"),
    partBody("near-body", "door-body", { path: door.path, iterations: door.iterations, from: { type: "instant", id: "pickup" } }),
  ], [
    { type: "instant", id: "pickup", at: { type: "second", second: 1 } },
  ], 2);
  const seq = sequence("timed-film", [{ id: "p1", shot: shot("s1", "timed", "hotel"), duration: 2 }]);
  assert.ok(compiler.replace([model, requestEnv(), stage, seq]).success);
  const film = compiler.film.prepare("timed-film");
  assert.ok(film.success, JSON.stringify(film.success ? [] : film.errors));
  const before = playView(film.value, 0.5);
  const left = playView(film.value, 1, "left");
  const right = playView(film.value, 1, "right");
  const after = playView(film.value, 1.5);
  const back = playView(film.value, 0.5);
  assert.ok(before.draws.some(({ placement }) => placement === door.id));
  assert.ok(left.draws.some(({ placement }) => placement === door.id));
  assert.ok(!right.draws.some(({ placement }) => placement === door.id));
  assert.ok(!after.draws.some(({ placement }) => placement === door.id));
  assert.ok(before.draws.some(({ placement }) => placement === sibling.id));
  assert.ok(right.draws.some(({ placement }) => placement === sibling.id));
  assert.deepEqual(back.draws, before.draws);
  assert.equal(right.environment?.placements.filter(({ path }) => path.join("/") === "wing/near/door").length, 1);
});

function requestEnv(): IAutoMovieEnvironmentDeclaration {
  return repeatedEnv();
}

test("two shots follow one repeated door edit fresh and retained across readers", () => {
  const model = cubeModel("door-body", 0.4);
  const replay: (() => void)[] = [];
  const run = (compiler: AutoMovieCompiler, edited: boolean, retain = false) => {
    const env = repeatedEnv(edited ? 2 : 0, edited ? 0.8 : 0.4);
    const compiledEnv = compiler.environment.compile(env);
    assert.ok(compiledEnv.success && compiledEnv.value);
    const nearDoor = compiledEnv.value.placements.find(({ path }) => path.join("/") === "wing/near/door")!;
    const stage = staging("two", [
      envBody("hotel", "hotel"),
      partBody("near-body", "door-body", { path: nearDoor.path, iterations: nearDoor.iterations }),
    ]);
    const seq = sequence("two-film", [
      { id: "p1", shot: shot("s1", "two", "hotel", 0, 1), duration: 1 },
      { id: "p2", shot: shot("s2", "two", "hotel", 1, 2), duration: 1 },
    ]);
    assert.ok(compiler.replace([model, env, stage, seq]).success);
    const film = compiler.film.prepare("two-film");
    assert.ok(film.success, JSON.stringify(film.success ? [] : film.errors));
    const transport = AutoMovieFilmOperations.transport();
    const sound = transport.sound(film.value);
    assert.ok(sound.success, JSON.stringify(sound.success ? [] : sound.errors));
    const sample = (second: number) => {
      const view = playView(film.value, second);
      const env = view.environment!;
      const world = compiler.environment.collisionWorld(env);
      const routes = compiler.environment.routeGraph(env);
      assert.ok(world.success && routes.success);
      return {
        camera: view.camera,
        bodyX: bodyX(view, 1),
        placements: env.placements.map(({ id, path, frame, bounds }) => ({ id, path, frame, bounds })),
        draws: view.draws.map(({ placement }) => placement),
        shapes: [...world.value.anchored, ...world.value.movable].map(({ id, entryId, bounds }) => ({ id, entryId, bounds })),
        routes: routes.value.links.map(({ connectorId, from, to }) => ({ connectorId, from, to })),
      };
    };
    const first = sample(0.5);
    const second = sample(1.5);
    assert.equal(first.bodyX, nearDoor.frame.position.x);
    assert.equal(second.bodyX, nearDoor.frame.position.x);
    assert.ok(!first.draws.includes(nearDoor.id));
    assert.ok(first.draws.some((id) => id.includes("/far/door")));
    if (retain) replay.push(() => {
      assert.deepEqual(sample(1.5), second);
      assert.deepEqual(sample(0.5), first);
      assert.deepEqual(transport.sound(film.value), sound);
    });
    return { first, second, sound: sound.value, nearDoorId: nearDoor.id };
  };
  using retained = new AutoMovieCompiler();
  const before = run(retained, false, true);
  const edited = run(retained, true, true);
  replay[0]!();
  assert.deepEqual(edited.first.camera, before.first.camera);
  assert.deepEqual(edited.second.camera, before.second.camera);
  const nearBefore = before.first.placements.filter(({ path }) => path[1] === "near");
  const nearEdited = edited.first.placements.filter(({ path }) => path[1] === "near");
  assert.notDeepEqual(nearEdited, nearBefore);
  const farBefore = before.first.placements.filter(({ path }) => path[1] === "far");
  assert.deepEqual(edited.first.placements.filter(({ path }) => path[1] === "far"), farBefore);
  assert.deepEqual(edited.first.placements, edited.second.placements);
  assert.deepEqual(edited.first.draws, before.first.draws);
  assert.deepEqual(edited.first.routes, before.first.routes);
  assert.equal(before.first.bodyX, 0);
  assert.equal(edited.first.bodyX, 2);
  const farShapes = (shot: typeof before.first) => shot.shapes.filter(({ entryId }) => entryId.includes("/far/"));
  assert.deepEqual(farShapes(edited.first), farShapes(before.first));
  assert.notDeepEqual(
    edited.first.shapes.filter(({ entryId }) => entryId.includes("/near/")),
    before.first.shapes.filter(({ entryId }) => entryId.includes("/near/")),
  );
  assert.deepEqual(edited.sound.events, before.sound.events);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(run(fresh, true), edited);
  assert.deepEqual(run(retained, false), before);
  for (const reread of replay) reread();
});

test("replacement claims resolve all active grounds at takeover for swap, ambiguity, disambiguation and delayed existence", () => {
  using compiler = new AutoMovieCompiler();
  const model = cubeModel("gate-body", 0.4);
  const baseA: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "groundA", axes: { gate: ["closed", "open"] }, choices: { gate: "open" },
    entries: [
      mass("gate", 3, { axis: "gate", option: "open" }),
      mass("sibling", 4),
    ],
  };
  const baseB: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "groundB", axes: { gate: ["closed", "open"] }, choices: { gate: "closed" },
    entries: [
      mass("gate", 5, { axis: "gate", option: "open" }),
      mass("sibling", 6),
    ],
  };
  const openB: IAutoMovieEnvironmentDeclaration = { ...baseB, choices: { gate: "open" } };
  const gatePath = { path: ["gate", "facade"] as const, iterations: [] as const };

  const swapStage = staging("swap", [
    envBody("A", "groundA"),
    envBody("B", "groundB"),
    partBody("gate-body", "gate-body", { ...gatePath, from: { type: "instant", id: "pickup" } }),
  ], [
    { type: "instant", id: "pickup", at: { type: "second", second: 1 } },
    { type: "set", id: "close-a", occurrence: ["A"], axis: "gate", to: "closed", at: { type: "instant", id: "pickup" } },
    { type: "set", id: "open-b", occurrence: ["B"], axis: "gate", to: "open", at: { type: "instant", id: "pickup" } },
  ], 2);
  assert.ok(compiler.replace([model, baseA, baseB, swapStage]).success);
  const swapped = compiler.staging.compile({ staging: "swap" });
  assert.ok(swapped.success, JSON.stringify(swapped.success ? [] : swapped.errors));
  const swappedClaim = swapped.value.motion.replacements?.find(({ body }) => body === "gate-body");
  assert.ok(swappedClaim);
  assert.equal(swappedClaim.ground, "B");
  assert.equal(motionX(swapped.value.motion, 2, 1.5), 5);

  const ambiguousStage = staging("ambiguous", [
    envBody("A", "groundA"),
    envBody("B", "groundB"),
    partBody("gate-body", "gate-body", { ...gatePath, from: { type: "instant", id: "pickup" } }),
  ], [
    { type: "instant", id: "pickup", at: { type: "second", second: 1 } },
    { type: "set", id: "open-b", occurrence: ["B"], axis: "gate", to: "open", at: { type: "instant", id: "pickup" } },
  ], 2);
  assert.ok(compiler.replace([model, baseA, baseB, ambiguousStage]).success);
  const ambiguous = compiler.staging.compile({ staging: "ambiguous" });
  assert.equal(ambiguous.success, false);
  assert.ok(ambiguous.errors.some(({ kind, reason }) =>
    kind === "ambiguous" && reason.includes("Several active placements")), JSON.stringify(ambiguous.errors));
  assert.ok(!(ambiguous.value?.motion.replacements ?? []).some(({ body }) => body === "gate-body"));

  const dedupeStage = staging("dedupe", [
    envBody("A", "groundA"),
    envBody("B", "groundB"),
    partBody("gate-body", "gate-body", { ...gatePath, from: { type: "instant", id: "pickup" } }),
  ], [
    { type: "instant", id: "pickup", at: { type: "second", second: 1 } },
    { type: "set", id: "close-a", occurrence: ["A"], axis: "gate", to: "closed", at: { type: "instant", id: "pickup" } },
  ], 2);
  assert.ok(compiler.replace([model, baseA, openB, dedupeStage]).success);
  const deduped = compiler.staging.compile({ staging: "dedupe" });
  assert.ok(deduped.success, JSON.stringify(deduped.success ? [] : deduped.errors));
  assert.equal(deduped.value.motion.replacements?.find(({ body }) => body === "gate-body")?.ground, "B");
  assert.equal(motionX(deduped.value.motion, 2, 1.5), 5);

  const delayedStage = staging("delayed", [
    envBody("A", "groundA"),
    {
      ...partBody("gate-body", "gate-body", gatePath),
      exists: { type: "interval", from: { type: "instant", id: "later" }, to: { type: "instant", id: "stop" } },
    },
  ], [
    { type: "instant", id: "later", at: { type: "second", second: 1 } },
    { type: "set", id: "close-a", occurrence: ["A"], axis: "gate", to: "closed", at: { type: "instant", id: "later" } },
  ], 2);
  const delayedSeq = sequence("delayed-film", [{ id: "p1", shot: shot("s1", "delayed", "groundA"), duration: 2 }]);
  assert.ok(compiler.replace([model, baseA, delayedStage, delayedSeq]).success);
  const delayed = compiler.staging.compile({ staging: "delayed" });
  assert.ok(delayed.success, JSON.stringify(delayed.success ? [] : delayed.errors));
  assert.equal(delayed.value.motion.replacements?.find(({ body }) => body === "gate-body")?.ground, "A");
  assert.equal(motionX(delayed.value.motion, 1, 1.5), 3);
  const delayedFilm = compiler.film.prepare("delayed-film");
  assert.ok(delayedFilm.success, JSON.stringify(delayedFilm.success ? [] : delayedFilm.errors));
  assert.equal(bodyX(playView(delayedFilm.value, 1.5), 1), 3);
});

test("rejecting a missing replacement restores its absent start and placement marker beside a valid claim and continued body", () => {
  using compiler = new AutoMovieCompiler();
  const model = cubeModel("gate-body", 0.4);
  const env: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "hall", axes: { gate: ["closed", "open"] }, choices: { gate: "open" },
    entries: [
      mass("gate", 3, { axis: "gate", option: "open" }),
      mass("sibling", 4),
    ],
  };
  const firstStage = staging("first", [envBody("hall", "hall"), {
    id: "walker", fixed: true, rig: { type: "reference", target: "part-model", id: "gate-body" },
    start: { in: { type: "world" }, place: { position: { x: 2, y: 0, z: 0 }, rotation: STILL } },
  }]);
  assert.ok(compiler.replace([model, env, firstStage]).success);
  const first = compiler.staging.compile({ staging: "first" });
  assert.ok(first.success, JSON.stringify(first.success ? [] : first.errors));
  const secondStage = staging("second", [
    envBody("hall", "hall"),
    {
      id: "walker", fixed: true, rig: { type: "reference", target: "part-model", id: "gate-body" },
    },
    partBody("gate-body", "gate-body", { path: ["gate", "facade"], iterations: [] }),
    partBody("sibling-body", "gate-body", { path: ["sibling", "facade"], iterations: [] }),
  ], [
    { type: "instant", id: "begin", at: { type: "second", second: 0 } },
    { type: "set", id: "close", occurrence: ["hall"], axis: "gate", to: "closed", at: { type: "instant", id: "begin" } },
  ], 2);
  assert.ok(compiler.replace([model, env, firstStage, secondStage]).success);
  const second = compiler.staging.compile({
    staging: "second",
    continues: { motion: first.value.motion, second: first.value.motion.interval.end },
  });
  assert.equal(second.success, false);
  assert.ok(second.errors.some(({ kind, segments, reason }) =>
    kind === "reference" && segments.includes("replaces") && reason.includes("No active placement")),
    JSON.stringify(second.errors));
  assert.ok(second.errors.some(({ kind, segments }) =>
    kind === "missing" && segments[0] === "bodies" && segments[2] === "start"),
    JSON.stringify(second.errors));
  assert.ok(second.value);
  assert.deepEqual(second.value.motion.replacements?.map(({ body }) => body), ["sibling-body"]);
  assert.equal(motionX(second.value.motion, 1, 0.5), 2);
  assert.equal(motionX(second.value.motion, 3, 0.5), 4);
});
