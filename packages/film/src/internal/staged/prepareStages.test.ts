import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieSequence,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IBinding } from "../binding/IBinding";
import type { filmQueries } from "../binding/filmQueries";
import { exposure } from "../camera/exposure";
import { placeCamera } from "../camera/placeCamera";
import { projection } from "../camera/projection";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { layoutEdit } from "../edit-clock/layoutEdit";
import { prepareProduction } from "../reader/prepareProduction";
import { postMotion } from "../test/staged/postMotion";
import type { IStages } from "./IStages";
import { prepareStages } from "./prepareStages";

test("isolates equal-key publications, findings and dependencies across edit and undo", () => {
  const red = Object.freeze({ id: "set", key: "same" }) as unknown as IAutoMovieCompiledEnvironment;
  const green = Object.freeze({ ...red });
  let queries = 0;
  function answer(env: IAutoMovieCompiledEnvironment) {
    ++queries;
    const color = env === red ? "red" : "green";
    return { success: true, value: [color], warnings: [{ reason: color }] };
  }
  const stages = prepareStages({
    trace(run: () => unknown) {
      const value = run();
      return { value, dependency: { complete: true, digest: String(queries) } };
    },
    environment: {
      display: answer, instances: answer, sights: answer,
      roomFaces: ({ environment }: { environment: IAutoMovieCompiledEnvironment }) => answer(environment),
      pose: ({ environment }: { environment: IAutoMovieCompiledEnvironment }) => answer(environment),
    },
  } as unknown as IAutoMovieCompilerRequest);
  function project(env: IAutoMovieCompiledEnvironment) {
    return stages.captureDependencies!(() => [
      stages.display(env), stages.instances(env), stages.sights!(env),
      stages.roomFaces!(env, "space"), stages.pose!({ environment: env }),
    ]);
  }
  const first = project(red);
  const edited = project(green);
  for (const [result, color] of [[first, "red"], [edited, "green"]] as const)
    for (const row of result.value) {
      assert.deepEqual(row?.value, [color]);
      assert.equal(row?.warnings?.[0]?.reason, color);
    }
  assert.notDeepEqual(first.dependencies, edited.dependencies);
  assert.deepEqual(project(red), first);
  assert.deepEqual(project(green), edited);
  assert.equal(queries, 10);
});

test("keeps mixed poses on their own traced publication after close", () => {
  const first = Object.freeze({ id: "set", key: "same" }) as unknown as IAutoMovieCompiledEnvironment;
  const second = Object.freeze({ ...first });
  let closed = false;
  let prepares = 0;
  let reads = 0;
  const stages = prepareStages({
    trace(run: () => unknown) {
      assert.ok(!closed, "no trace may be opened for a prepared sample");
      const value = run();
      return { value, dependency: { complete: true, digest: String(prepares) } };
    },
    environment: {
      pose() { assert.fail("a prepared pose must not call the compiler"); },
      preparePose(base: IAutoMovieCompiledEnvironment) {
        ++prepares;
        const owner = base === first ? "first" : "second";
        return ({ states, released }: Omit<IAutoMovieCompilerEnvironment.IPose, "environment">) => {
          ++reads;
          const key = [owner, states![0]!.state.turn![0], ...(released ?? [])].join("/");
          return { success: true, value: { ...base, key }, warnings: [{ reason: owner }] };
        };
      },
      display: (stage: IAutoMovieCompiledEnvironment) => ({ success: true, value: [stage.key] }),
      instances: () => ({ success: true, value: [] }),
      sights: () => ({ success: true, value: [] }),
      roomFaces: () => ({ success: true, value: [] }),
    },
  } as unknown as IAutoMovieCompilerRequest);
  const bind = (base: IAutoMovieCompiledEnvironment) =>
    stages.captureDependencies!(() => stages.preparePose!(base, [["door"]])!);
  const a = bind(first);
  const b = bind(second);
  const again = bind(first);
  assert.equal(prepares, 2);
  assert.deepEqual(a.dependencies, again.dependencies);
  assert.notDeepEqual(a.dependencies, b.dependencies);
  closed = true;
  const turn = [30];
  const released = ["panel"];
  const read = (prepared: typeof a, owner: string) => {
    const sampled = stages.captureDependencies!(() => {
      const pose = prepared.value({ states: [{ path: ["door"], state: { turn } }], released });
      const stage = pose.value!;
      assert.equal(pose.warnings![0]!.reason, owner);
      assert.deepEqual(stages.display(stage).value, [[owner, turn[0], ...released].join("/")]);
      stages.instances(stage);
      stages.roomFaces!(stage, "hall");
      stages.sights!(stage);
    });
    assert.deepEqual(sampled.dependencies, Array(5).fill(prepared.dependencies[0]));
  };
  read(a, "first");
  read(b, "second");
  read(again, "first");
  assert.equal(reads, 2);
  released.pop();
  read(a, "first");
  turn[0] = 60;
  read(a, "first");
  assert.equal(reads, 4);
  assert.equal(prepares, 2);
});

test.each([16, 32])("bounds retained poses over %i seeks and preserves signed zero", (count) => {
  let calls = 0;
  const environment = Object.freeze({ id: "set", key: "k" }) as unknown as IAutoMovieCompiledEnvironment;
  const stages = prepareStages({ environment: {
    pose(input: IAutoMovieCompilerEnvironment.IPose) {
      ++calls;
      return { success: true, value: { ...environment, key:
        String(1 / input.at!) + "/" + String(1 / input.states![0]!.state.angle![0]!) } };
    },
  } } as unknown as IAutoMovieCompilerRequest);
  const read = (at: number, angle: number) => stages.pose!({
    environment, at, states: [{ path: ["door"], state: { angle: [angle] } }],
  })!.value!;
  const first = read(0, 0);
  assert.equal(first.key, "Infinity/Infinity");
  assert.equal(read(-0, 0).key, "-Infinity/Infinity");
  assert.equal(read(0, -0).key, "Infinity/-Infinity");
  assert.equal(read(0, 0), first);
  assert.equal(calls, 3);
  for (let i = 1; i <= count; ++i) {
    const current = read(i, i);
    assert.equal(read(i, i), current);
  }
  assert.equal(calls, count + 3);
  assert.deepEqual(read(0, 0), first);
  assert.equal(calls, count + 4);
});

test.each([8, 16])("shares ordered choices and failed layout reads across %i plays without losing uses", (count) => {
  let matched = 0;
  let declarations = 0;
  const requests: string[] = [];
  const work = { occurrences: 0, dependencies: 0, boundaries: 0, operations: 0 };
  const stages = prepareStages({
    debit(kind: keyof typeof work, units = 1) { work[kind] += units; },
    trace(read: () => unknown) {
      const value = read();
      return { value, dependency: { complete: true, digest: String(requests.length) } };
    },
    environment: {
      compile(input: IAutoMovieEnvironmentDeclaration) {
        const selected = input.choices!.lamp!;
        requests.push(selected);
        return selected === "missing"
          ? { success: false, value: null, errors: [{ reason: "missing bulb" }] }
          : { success: true, value: { id: input.id }, warnings: [{ reason: "dim" }] };
      },
    },
  } as unknown as IAutoMovieCompilerRequest);
  const rows = Array.from({ length: 4 * count }, (_, i) => ({
    from: Math.floor(i / 2),
    get choices() {
      ++matched;
      assert.equal(work.occurrences, matched);
      return { '["deck"]': { lamp: i % 2 ? "missing" : "on" }, '["elsewhere"]': { lamp: "off" } };
    },
  }));
  const play = (scope: string) => stages.captureDependencies!(() => {
    const declaration = stages.declaration({
      target: "environment", id: "yard", scope: [{ type: "scene", id: scope }],
    }, () => {
      ++declarations;
      return { success: true, value: { type: "environment", id: "yard", entries: [] } };
    });
    assert.ok(declaration.success && declaration.value !== null);
    const findings: string[] = [];
    const spans = stages.timeline(declaration.value, "deck", rows, ({ result }) => {
      findings.push(result.success ? result.warnings![0]!.reason : result.errors[0]!.reason);
    });
    return { findings, spans };
  });
  const first = play("one");
  assert.deepEqual(first.value.findings, rows.map((_, i) => i % 2 ? "missing bulb" : "dim"));
  assert.deepEqual(first.value.spans.map(({ from, layout }) => [from, layout!.result.success]),
    rows.map(({ from }, i) => [from, i % 2 === 0]));
  assert.deepEqual(first.dependencies.map((dependency) => dependency.digest),
    ["0", ...rows.map((_, i) => i % 2 ? "2" : "1")]);
  for (let i = 1; i < count; ++i) assert.deepEqual(play("one"), first);
  assert.deepEqual(requests, ["on", "missing"]);
  assert.deepEqual([matched, declarations], [rows.length, 1]);
  assert.deepEqual(work, {
    occurrences: rows.length, boundaries: rows.length / 2,
    operations: 2 * rows.length + 2, dependencies: count * (rows.length + 1),
  });
  const other = play("two");
  assert.deepEqual(other.value.findings, first.value.findings);
  assert.notDeepEqual(other.dependencies, first.dependencies);
  assert.deepEqual(requests, ["on", "missing", "on", "missing"]);
  assert.deepEqual([matched, declarations], [2 * rows.length, 2]);
  assert.deepEqual(work, {
    occurrences: 2 * rows.length, boundaries: rows.length,
    operations: 4 * rows.length + 4, dependencies: (count + 1) * (rows.length + 1),
  });
});

test("a motion and an environment are prepared once for all shots that share them", (): void => {
  const compiled: string[] = [];
  const displayed: string[] = [];
  const envOne = { id: "one" };
  const envTwo = { id: "two" };
  const stages: IStages = prepareStages({
    environment: {
      compile: (selection: IAutoMovieCompilerSelection<"environment">) => {
        compiled.push(selection.id);
        const value = selection.scope?.[0]?.id === "one" ? envOne : envTwo;
        return { success: true, value, errors: [] };
      },
      display: (environment: { readonly id: string }) => {
        displayed.push(environment.id);
        return { success: true, value: [], errors: [] };
      },
    },
  } as unknown as IAutoMovieCompilerRequest);
  const origin = { x: 0, y: 0, z: 0 };
  const motion: IAutoMovieStagedMotion = postMotion(origin, origin);
  const known: IStages.IMotion = stages.motion(motion);
  assert.equal(stages.motion(motion), known);
  assert.notEqual(stages.motion(postMotion(origin, origin)), known);

  // Each shot selects its environment with an object of its own.
  function court(act: string): IAutoMovieCompilerSelection<"environment"> {
    return { target: "environment", id: "court", scope: [{ type: "sequence", id: act }] };
  }
  const first: ReturnType<IStages["environment"]> = stages.environment(court("one"));
  assert.equal(stages.environment(court("one")), first);
  assert.deepEqual(compiled, ["court"]);
  // Display projection is shared across N plays of the same compiled environment.
  for (const count of [8, 16]) {
    const firstDisplay = stages.display(first.value!);
    for (let i: number = 0; i < count; ++i)
      assert.equal(stages.display(first.value!), firstDisplay);
  }
  assert.deepEqual(displayed, ["one"]);
  // Positive control: a second compiled environment projects once of its own.
  const second: ReturnType<IStages["environment"]> = stages.environment(court("two"));
  assert.deepEqual(compiled, ["court", "court"]);
  stages.display(second.value!);
  stages.display(second.value!);
  assert.deepEqual(displayed, ["one", "two"]);
});

test("prepareProduction shares environment display across plays with real placements, warnings, light sets and isolated cameras", (): void => {
  const origin = { x: 0, y: 0, z: 0 };
  const motion: IAutoMovieStagedMotion = postMotion(origin, origin);
  const queries: ReturnType<typeof filmQueries> = {
    projection: (_req, lens) => ({ success: true, value: projection(lens)! }),
    exposure: (_req, input) => ({ success: true, value: exposure(input) }),
    placement: (_req, key) => ({ success: true, value: placeCamera(key) }),
  };

  for (const count of [4, 8]) {
    const displayed: string[] = [];
    const envOne = {
      id: "court-a",
      placements: [{ path: ["prop", "lamp"], iterations: [], transform: { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } } }],
    } as unknown as IAutoMovieEnvironment;
    const envTwo = {
      id: "court-b",
      placements: [{ path: ["prop", "bench"], iterations: [], transform: { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } } }],
    } as unknown as IAutoMovieEnvironment;
    const dayLights: IAutoMovieEnvironmentLightSet = {
      id: "day",
      lights: [{ light: { id: "sun" } }],
    } as unknown as IAutoMovieEnvironmentLightSet;
    const nightLights: IAutoMovieEnvironmentLightSet = {
      id: "night",
      lights: [{ light: { id: "moon" } }, { light: { id: "lamp" } }],
    } as unknown as IAutoMovieEnvironmentLightSet;
    const request = {
      environment: {
        compile: (sel: IAutoMovieCompilerSelection<"environment">) => ({
          success: true,
          value: sel.id === "env-a" ? envOne : envTwo,
          errors: [],
        }),
        display: (env: { readonly id: string }) => {
          displayed.push(env.id);
          return {
            success: true,
            value: [{ placement: env.id === "court-a" ? "prop/lamp" : "prop/bench", model: { id: env.id } }],
            warnings: [{
              domain: "compiler" as const,
              producer: "environment.display",
              kind: "service" as const,
              severity: "warning" as const,
              path: "$env.display",
              segments: ["display"],
              value: env.id,
              sources: [],
              iterations: [],
              expected: "Clean display",
              reason: `Display notice for ${env.id}.`,
              fix: "Check display.",
            }],
            errors: [],
          };
        },
        lightSets: () => ({ success: true, value: [dayLights, nightLights], errors: [] }),
        lights: () => ({ success: true, value: dayLights, errors: [] }),
      },
    } as unknown as IAutoMovieCompilerRequest;

    // First `count` plays share env-a with alternating lightSets and distinct camera positions;
    // final play uses env-b as positive control.
    const totalPlays: number = count + 1;
    const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
      id: "film",
      name: null,
      type: "sequence",
      rate: { numerator: 24, denominator: 1 },
      entries: Array.from({ length: totalPlays }, (_, i) => ({
        type: "play" as const,
        id: `play-${i}`,
        shot: { type: "reference" as const, target: "shot" as const, id: `shot-${i}` },
        trim: { type: "seconds" as const, start: 0, duration: 1 },
        playbackRate: 1,
        transition: null,
      })),
    };
    const source = { start: exactSeconds(0), end: exactSeconds(4), events: [] };
    const laid = layoutEdit(
      sequence,
      new Map(sequence.entries.map((entry) => [entry.id, source])),
    );
    assert.ok(laid.success);
    const bindings: Map<string, IBinding> = new Map(
      sequence.entries.map((entry, i): [string, IBinding] => [
        entry.id,
        {
          selection: { target: "shot", id: `shot-${i}` },
          scene: { target: "scene", id: i < count ? "scene-a" : "scene-b" },
          sceneName: null,
          staging: {
            selection: { target: "staging", id: "st" },
            tolerance: { distance: 0.01, angle: 0.1, time: 0.001 },
            replaces: new Map(),
            grounds: new Set(),
            asked: { staging: { target: "staging", id: "st" } },
            compiled: { motion, report: { statements: [] } as unknown as IBinding["staging"]["compiled"]["report"] },
          },
          before: [],
          environment: { target: "environment", id: i < count ? "env-a" : "env-b" },
          models: [],
          shot: {
            type: "shot",
            id: `shot-${i}`,
            name: null,
            source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 4 } },
            subjects: [],
            editorialMarkers: [],
            practicalSurfaces: [],
            surfaceGraphics: [],
            fonts: [],
            flames: [],
            events: [],
            placement: {
              type: "fixed",
              frame: {
                position: { x: i + 1, y: 0, z: 5 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
            solve: { type: "track" },
            lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
            focus: { type: "distance", metres: 5 },
            exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
            adjustments: [],
            clearance: { type: "refuse", radius: 0.1 },
            lightSet: i % 2 === 0 ? "day" : "night",
          },
          range: source,
        },
      ]),
    );

    const prepared = prepareProduction(request, queries, {
      sequence,
      edit: laid.value,
      bindings,
    });
    assert.ok(prepared.success);
    // Display projected once for env-a across `count` plays, plus once for env-b positive control.
    assert.deepEqual(displayed, ["court-a", "court-b"]);
    // Every play receives its display warning even when sharing the cached display projection.
    assert.equal(prepared.warnings?.length, totalPlays);
    // Cameras and light sets remain isolated per play while draws are shared.
    const view0 = prepared.value.read(0.5);
    const view1 = prepared.value.read(1.5);
    assert.ok(view0.success && view1.success);
    assert.ok(view0.value.picture.type === "play" && view1.value.picture.type === "play");
    assert.equal(view0.value.picture.view.camera.position.x, 1);
    assert.equal(view1.value.picture.view.camera.position.x, 2);
    assert.equal(view0.value.picture.view.lighting?.lights.length, 1);
    assert.equal(view1.value.picture.view.lighting?.lights.length, 2);
    assert.equal(view0.value.picture.view.draws, view1.value.picture.view.draws);
    assert.equal(view0.value.picture.view.draws.length, 1);
  }
});
