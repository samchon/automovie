import assert from "node:assert/strict";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieFilmView,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieFilmOperations } from "../../operations/AutoMovieFilmOperations";
import { postMotion } from "../test/staged/postMotion";

const IDENTITY_ROT = { x: 0, y: 0, z: 0, w: 1 } as const;
const POST_BODY = { id: "post", rig: { type: "rig", id: "post" } } as const;

interface IFixture {
  readonly envId?: string;
  readonly states: readonly { readonly from: number; readonly choices: Readonly<Record<string, Readonly<Record<string, string>>>> }[];
  readonly bodies: readonly object[];
  readonly envDecl?: object;
  readonly compile?: (declaration: IAutoMovieEnvironmentDeclaration) => string;
  readonly placements?: readonly object[];
  readonly instances?: readonly object[];
  readonly motion?: (base: IAutoMovieStagedMotion) => IAutoMovieStagedMotion;
  readonly shotExtra?: Record<string, unknown>;
  readonly draws?: (declaration: IAutoMovieEnvironmentDeclaration, id: string) => readonly IAutoMovieCompilerEnvironment.IDraw[];
}

function prepareFixture(options: IFixture) {
  const envId: string = options.envId ?? "room";
  const envDecl = options.envDecl ?? {
    type: "environment",
    id: envId,
    axes: { mood: ["day", "night"], lighting: ["dim", "bright"] },
    choices: { mood: "day", lighting: "dim" },
    entries: [],
  };
  const base = postMotion({ x: 0, y: 1, z: -4 }, { x: 0, y: 0, z: 0 });
  const motion: IAutoMovieStagedMotion = options.motion
    ? options.motion(base)
    : {
        ...base,
        environmentStates: options.states,
      };
  const members: readonly object[] = [
    envDecl,
    {
      type: "staging",
      id: "stage-15",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      bodies: options.bodies,
    },
    {
      type: "scene",
      id: "scene-15",
      name: null,
      environment: { type: "reference", target: "environment", id: envId },
      staging: { type: "reference", target: "staging", id: "stage-15" },
    },
    {
      type: "shot",
      id: "shot-15",
      name: null,
      scene: { type: "reference", target: "scene", id: "scene-15" },
      source: { start: { type: "second", seconds: 0 }, end: { type: "second", seconds: 2 } },
      lens: { focalLength: 50, sensorWidth: 36, sensorHeight: 24, shiftX: 0, shiftY: 0, near: 0.1, far: 100 },
      focus: { type: "distance", metres: 4 },
      exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
      clearance: { type: "refuse", radius: 0.1 },
      solve: { type: "track" },
      lightSet: null,
      subjects: [{ id: "hero", frames: [{ type: "body", body: "post", frame: "base" }], hard: null, dead: null }],
      placement: { type: "fixed", frame: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY_ROT } },
      ...options.shotExtra,
    },
    {
      type: "sequence",
      id: "edit",
      name: null,
      rate: { numerator: 24, denominator: 1 },
      entries: [{
        type: "play",
        id: "play-1",
        shot: { type: "reference", target: "shot", id: "shot-15" },
        trim: { type: "seconds", start: 0, duration: 2 },
        playbackRate: 1,
        transition: null,
        continuity: [],
      }],
    },
  ];
  const compiled: string[] = [];
  const registry: IAutoMovieCompilerRegistry = { register: (d) => (c, k) => d.execute(c, k) };
  const bind = AutoMovieFilmOperations.install(registry);
  const context: IAutoMovieCompilerQueryContext = {
    digest: () => "sha256:15",
    size: () => 0,
    index: () => [],
    member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
      const found = scope.length
        ? undefined
        : members.find((m) => (m as Record<string, unknown>).type === target && (m as Record<string, unknown>).id === id);
      return found
        ? ({ id, field: (name: string) => ({ value: (found as Record<string, unknown>)[name] }) } as unknown as ReturnType<IAutoMovieCompilerQueryContext["member"]>)
        : undefined;
    },
    service<I, O>(_n: string, fn: (i: I) => O, i: I): O {
      return fn(i);
    },
  };
  const request: IAutoMovieCompilerRequest = {
    model: { product: () => ({ success: false, value: null, errors: [] }) } as unknown as IAutoMovieCompilerModel,
    environment: {
      compile: (arg: unknown) => {
        const declaration = arg as IAutoMovieEnvironmentDeclaration;
        const mood: string = declaration.choices?.mood ?? "day";
        const lighting: string = declaration.choices?.lighting ?? "dim";
        const id: string = options.compile ? options.compile(declaration) : `${envId}-${mood}-${lighting}`;
        compiled.push(id);
        return {
          success: true as const,
          value: {
            id, scope: [], key: `k-${id}`, spaces: [], placements: options.placements ?? [],
          } as unknown as IAutoMovieCompiledEnvironment,
        };
      },
      display: (arg: unknown) => {
        const id = (arg as { readonly id?: string }).id ?? "room-day-dim";
        return {
          success: true as const,
          value: options.draws ? options.draws(arg as IAutoMovieEnvironmentDeclaration, id) : [],
        };
      },
      instances: () => ({ success: true as const, value: options.instances ?? [] }),
      lights: () => ({ success: true as const, value: null }),
      lightSets: () => ({ success: true as const, value: [] }),
      collisionWorld: () => ({ success: true as const, value: { key: "k", anchored: [], movable: [] } }),
      anchor: () => ({ success: false as const, value: null, errors: [] }),
    } as unknown as IAutoMovieCompilerEnvironment,
    motion: {} as unknown as IAutoMovieCompilerMotion,
    staging: { compile: () => ({ success: true, value: { motion, report: { statements: [] } } }) } as unknown as IAutoMovieCompilerRequest["staging"],
    with: () => request,
    run: (_s, ev) => ev(context) as never,
  };
  const prod = bind(request).prepare("edit");
  assert.ok(prod.success, JSON.stringify(prod.success ? [] : prod.errors));
  return { prod: prod.value, compiled, warnings: prod.warnings ?? [] };
}

function environmentId(result: ReturnType<ReturnType<typeof prepareFixture>["prod"]["read"]>): string | null {
  assert.ok(result.success && result.value.picture.type === "play", JSON.stringify(result.success ? [] : result.errors));
  return result.value.picture.view.environment?.id ?? null;
}

function changes(result: ReturnType<ReturnType<typeof prepareFixture>["prod"]["read"]>): boolean {
  assert.ok(result.success && result.value.picture.type === "play");
  return result.value.picture.view.environmentChanges === true;
}

test("uses the first state at staging start, refuses opening left and keeps delayed spans on base", () => {
  const single = { id: "room", rig: { type: "reference", target: "environment", id: "room" } };
  const start = prepareFixture({
    bodies: [POST_BODY, single],
    states: [{ from: 0, choices: { '["room"]': { mood: "night", lighting: "dim" } } }],
  });
  assert.equal(environmentId(start.prod.read(0)), "room-night-dim");
  const right0 = start.prod.present(0, "right");
  assert.equal(environmentId(right0), "room-night-dim");
  assert.equal(start.prod.present(0, "left").success, false);
  assert.equal(changes(right0), true);
  const calls = start.compiled.length;
  start.prod.read(0);
  start.prod.present(0, "right");
  start.prod.read(0);
  assert.equal(start.compiled.length, calls);

  const delayed = prepareFixture({
    bodies: [POST_BODY, single],
    states: [{ from: 1, choices: { '["room"]': { mood: "night", lighting: "dim" } } }],
  });
  assert.equal(environmentId(delayed.prod.read(0.5)), "room-day-dim");
  assert.equal(environmentId(delayed.prod.present(1, "left")), "room-day-dim");
  assert.equal(environmentId(delayed.prod.present(1, "right")), "room-night-dim");
  assert.equal(environmentId(delayed.prod.read(0.5)), "room-day-dim");
});

test("resolves equal-start rows in authored order on both sides and on reverse seeks", () => {
  const single = { id: "room", rig: { type: "reference", target: "environment", id: "room" } };
  const fixture = prepareFixture({
    bodies: [POST_BODY, single],
    states: [
      { from: 0, choices: { '["room"]': { mood: "night", lighting: "dim" } } },
      { from: 1, choices: { '["room"]': { mood: "day", lighting: "dim" } } },
      { from: 1, choices: { '["room"]': { mood: "night", lighting: "bright" } } },
    ],
  });
  assert.equal(environmentId(fixture.prod.present(1, "left")), "room-night-dim");
  assert.equal(environmentId(fixture.prod.present(1, "right")), "room-night-bright");
  assert.equal(environmentId(fixture.prod.read(1)), "room-night-bright");
  for (const [second, side, expected] of [
    [1, "left", "room-night-dim"],
    [1, "right", "room-night-bright"],
    [0.5, undefined, "room-night-dim"],
    [1, "left", "room-night-dim"],
    [1, "right", "room-night-bright"],
  ] as const) {
    const result = side === undefined ? fixture.prod.read(second) : fixture.prod.present(second, side);
    assert.equal(environmentId(result), expected);
  }
  const calls = fixture.compiled.length;
  fixture.prod.present(1, "left");
  fixture.prod.present(1, "right");
  assert.equal(fixture.compiled.length, calls);
});

test("does not claim a timed environment change when no choice is active", () => {
  const single = { id: "room", rig: { type: "reference", target: "environment", id: "room" } };
  const fixture = prepareFixture({
    bodies: [POST_BODY, single],
    states: [{ from: 0, choices: {} }],
  });
  const result = fixture.prod.read(0);
  assert.equal(environmentId(result), "room-day-dim");
  assert.equal(changes(result), false);
  const calls = fixture.compiled.length;
  fixture.prod.read(0);
  fixture.prod.present(0, "right");
  assert.equal(fixture.compiled.length, calls);
});

test("reports several-ground state choices once, keeps base, and excludes unrelated or alias roots", () => {
  const two = [
    { id: "post", rig: { type: "rig", id: "post" } },
    { id: "g1", rig: { type: "reference", target: "environment", id: "room" } },
    { id: "g2", rig: { type: "reference", target: "environment", id: "room" } },
  ];
  const issueFor = (states: IFixture["states"]) => {
    const fixture = prepareFixture({ bodies: two, states });
    const result = fixture.prod.read(0.5);
    assert.ok(result.success && result.value.picture.type === "play");
    return {
      id: environmentId(result),
      findings: fixture.warnings.filter((finding) => finding.producer === "film.prepare" &&
        finding.kind === "edit" && finding.segments.slice(-2).join("/") === "scene/environment"),
    };
  };
  const g1 = issueFor([{ from: 0, choices: { '["g1"]': { mood: "night", lighting: "dim" } } }]);
  assert.equal(g1.id, "room-day-dim");
  assert.equal(g1.findings.length, 1);
  assert.equal(g1.findings[0]!.value, '["g1"]');
  assert.match(g1.findings[0]!.reason, /g1.*g2/u);
  assert.equal(issueFor([{ from: 0, choices: { '["unrelated"]': { mood: "night", lighting: "dim" } } }]).findings.length, 0);
  assert.equal(issueFor([{ from: 0, choices: { '["room"]': { mood: "night", lighting: "dim" } } }]).findings.length, 0);
  assert.equal(issueFor([{ from: 0, choices: { '["g1"]': {} } }]).findings.length, 0);

  const single = prepareFixture({
    bodies: [
      POST_BODY,
      { id: "g1", rig: { type: "reference", target: "environment", id: "room" } },
    ],
    states: [{ from: 0, choices: { '["g1"]': { mood: "night", lighting: "dim" } } }],
  });
  const result = single.prod.read(0.5);
  assert.equal(environmentId(result), "room-night-dim");
  const findings = "errors" in result ? result.errors : [];
  assert.equal(findings.filter((finding) => finding.kind === "edit" &&
    finding.segments.slice(-2).join("/") === "scene/environment").length, 0);
});

test("removes a taken-over planting transform at its timed pickup and restores it on reverse seek", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT };
  const plant = (id: string, x: number, iteration: number) => ({
    id: `terrain/grove/${id}`,
    entryId: "terrain/grove",
    path: ["terrain", "grove", id] as readonly [string, ...string[]],
    iterations: [1, iteration],
    frame: { position: { x, y: 0, z: 0 }, rotation: IDENTITY_ROT },
    model: null,
    bounds: { min: { x: x - 0.1, y: 0, z: -0.1 }, max: { x: x + 0.1, y: 0.2, z: 0.1 } },
    anchored: false,
    anchoredParts: [],
  });
  const instances = [{
    path: ["terrain", "grove"] as readonly [string, ...string[]],
    frame,
    prototypes: [{ id: "pine", model: { id: "pine" } }],
    transforms: [
      { id: "plant-0", prototype: "pine", translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT, scale: { x: 1, y: 1, z: 1 } },
      { id: "plant-1", prototype: "pine", translation: { x: 2, y: 0, z: 0 }, rotation: IDENTITY_ROT, scale: { x: 1, y: 1, z: 1 } },
    ],
  }];
  const fixture = prepareFixture({
    states: [],
    bodies: [
      { id: "room", rig: { type: "reference", target: "environment", id: "room" } },
      {
        id: "post",
        rig: { type: "rig", id: "post" },
        replaces: { path: ["terrain", "grove", "plant-0"], iterations: [1, 0], from: { type: "instant", id: "pickup" } },
      },
    ],
    placements: [plant("plant-0", 0, 0), plant("plant-1", 2, 1)],
    instances,
    motion: (base) => {
      const body = base.bodies[0]!;
      return {
        ...base,
        bodies: [{
          ...body,
          pickup: 1,
          exists: [{ start: 0, end: 4 }],
          placements: [{ type: "free", interval: { start: 0, end: 4 }, place: 0, attitude: 1 }],
        }],
        replacements: [{ body: "post", ground: "room", path: ["terrain", "grove", "plant-0"], iterations: [1, 0] }],
      };
    },
  });
  const ids = (result: ReturnType<typeof fixture.prod.read>) => {
    assert.ok(result.success && result.value.picture.type === "play", JSON.stringify(result.success ? [] : result.errors));
    return result.value.picture.view.instances?.flatMap((set) => set.transforms.map(({ id }) => id)) ?? [];
  };
  assert.deepEqual(ids(fixture.prod.read(0.5)), ["plant-0", "plant-1"]);
  assert.deepEqual(ids(fixture.prod.present(1, "left")), ["plant-0", "plant-1"]);
  assert.deepEqual(ids(fixture.prod.present(1, "right")), ["plant-1"]);
  assert.deepEqual(ids(fixture.prod.read(1.5)), ["plant-1"]);
  assert.deepEqual(ids(fixture.prod.read(0.5)), ["plant-0", "plant-1"]);

  const unconditional = prepareFixture({
    states: [],
    bodies: [
      { id: "room", rig: { type: "reference", target: "environment", id: "room" } },
      {
        id: "post",
        rig: { type: "rig", id: "post" },
        replaces: { path: ["terrain", "grove", "plant-1"], iterations: [1, 1] },
      },
    ],
    placements: [plant("plant-0", 0, 0), plant("plant-1", 2, 1)],
    instances,
    motion: (base) => ({
      ...base,
      replacements: [{ body: "post", ground: "room", path: ["terrain", "grove", "plant-1"], iterations: [1, 1] }],
    }),
  });
  assert.deepEqual(ids(unconditional.prod.read(0.5)), ["plant-0"]);
  assert.deepEqual(ids(unconditional.prod.read(1.5)), ["plant-0"]);
});

test("prepares practical surfaces against the active timed state layout", () => {
  const draw = (id: string): readonly IAutoMovieCompilerEnvironment.IDraw[] => [{
    placement: "draw",
    model: {
      id: `model-${id}`,
      name: null,
      origin: "generated",
      asset: null,
      body: null,
      materials: id.includes("night")
        ? [{ id: "lit" }, { id: "dark" }]
        : [{ id: "lit" }],
      parts: [{ id: "part", name: "part", material: "lit", attachedBone: null, transform: null }],
      affordances: [],
    },
  } as unknown as IAutoMovieCompilerEnvironment.IDraw];
  const fixture = prepareFixture({
    bodies: [
      POST_BODY,
      { id: "room", rig: { type: "reference", target: "environment", id: "room" } },
    ],
    states: [{ from: 0, choices: { '["room"]': { mood: "night", lighting: "dim" } } }],
    draws: (_declaration, id) => draw(id),
    shotExtra: {
      practicalSurfaces: [{
        node: "draw",
        part: "part",
        keys: [
          { time: 0, material: "lit" },
          { time: 1, material: "dark" },
        ],
      }],
    },
  });
  const at0 = fixture.prod.read(0);
  const at1 = fixture.prod.read(1);
  assert.ok(at0.success && at0.value.picture.type === "play");
  assert.ok(at1.success && at1.value.picture.type === "play");
  assert.equal(at0.value.picture.view.practicalSurfaces[0]?.material, "lit");
  assert.equal(at1.value.picture.view.practicalSurfaces[0]?.material, "dark");
  assert.equal(fixture.warnings.filter((finding) => finding.producer === "film.material").length, 0,
    "an unreachable base layout does not report material findings");
});

test("validates practical material keys only on the layout active during their interval", () => {
  const draw = (id: string): readonly IAutoMovieCompilerEnvironment.IDraw[] => {
    const material = id.includes("night") ? "dark" : "lit";
    return [{
      placement: "draw",
      model: {
        id: `model-${id}`,
        name: null,
        origin: "generated",
        asset: null,
        body: null,
        materials: [{ id: material }],
        parts: [{ id: "part", name: "part", material, attachedBone: null, transform: null }],
        affordances: [],
      },
    } as unknown as IAutoMovieCompilerEnvironment.IDraw];
  };
  const fixture = prepareFixture({
    bodies: [
      POST_BODY,
      { id: "room", rig: { type: "reference", target: "environment", id: "room" } },
    ],
    states: [{ from: 1, choices: { '["room"]': { mood: "night", lighting: "dim" } } }],
    draws: (_declaration, id) => draw(id),
    shotExtra: {
      practicalSurfaces: [{
        node: "draw",
        part: "part",
        keys: [
          { time: 0, material: "lit" },
          { time: 1, material: "dark" },
        ],
      }],
    },
  });
  const at0 = fixture.prod.read(0);
  const at1Left = fixture.prod.present(1, "left");
  const at1Right = fixture.prod.present(1, "right");
  const at1 = fixture.prod.read(1);
  const back = fixture.prod.read(0);
  const viewOf = (
    result: ReturnType<typeof fixture.prod.read> | ReturnType<typeof fixture.prod.present>,
  ): IAutoMovieFilmView => {
    if (!result.success || result.value === null)
      assert.fail(JSON.stringify(result.success ? [] : result.errors));
    const value = result.value;
    if (value.picture.type !== "play") assert.fail(JSON.stringify(value.picture));
    return value.picture.view;
  };
  assert.equal(viewOf(at0).practicalSurfaces[0]?.material, "lit");
  assert.equal(viewOf(at1Left).practicalSurfaces[0]?.material, "lit");
  assert.equal(viewOf(at1Right).practicalSurfaces[0]?.material, "dark");
  assert.equal(viewOf(at1).practicalSurfaces[0]?.material, "dark");
  assert.equal(viewOf(back).practicalSurfaces[0]?.material, "lit");
  assert.equal(fixture.warnings.filter((finding) => finding.producer === "film.material").length, 0);
});
