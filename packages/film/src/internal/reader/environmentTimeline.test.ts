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
import { filmFinding } from "../diagnostics/filmFinding";
import { inspectSample } from "../inspection/inspectSample";
import { prepareProductionSoundSampler } from "../sound-planning/prepareProductionSoundSampler";
import { postMotion } from "../test/staged/postMotion";
import { ProductionReader } from "./ProductionReader";
import { shotDemandBounds } from "./shotDemandBounds";

const IDENTITY_ROT = { x: 0, y: 0, z: 0, w: 1 } as const;
const POST_BODY = { id: "post", rig: { type: "rig", id: "post" } } as const;

interface IFixture {
  readonly envId?: string;
  readonly trim?: { start: number; duration: number };
  readonly placementsFor?: (id: string) => readonly object[];
  readonly lighting?: object;
  readonly states: readonly { readonly from: number; readonly choices: Readonly<Record<string, Readonly<Record<string, string>>>> }[];
  readonly bodies: readonly object[];
  readonly envDecl?: object;
  readonly compile?: (declaration: IAutoMovieEnvironmentDeclaration) => string;
  readonly placements?: readonly object[];
  readonly instances?: readonly object[];
  readonly pose?: (input: IAutoMovieCompilerEnvironment.IPose) => object;
  readonly preparePose?: IAutoMovieCompilerEnvironment["preparePose"];
  readonly instanceRead?: (stage: IAutoMovieCompiledEnvironment) => object;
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
        trim: { type: "seconds", start: 0, duration: 2, ...options.trim },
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
            id, scope: [], key: `k-${id}`, spaces: [], placements: options.placementsFor?.(id) ?? options.placements ?? [],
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
      ...(options.pose && { pose: options.pose }),
      ...(options.preparePose && { preparePose: options.preparePose }),
      instances: options.instanceRead ?? (() => ({ success: true as const, value: options.instances ?? [] })),
      lights: () => ({ success: true as const, value: options.lighting ?? null }),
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

  const fixedId = "terrain/grove/plant-1";
  const staticIds = new Set([fixedId]);
  for (const count of [8, 16]) {
    const iterate = Set.prototype[Symbol.iterator];
    let scans = 0;
    try {
      Set.prototype[Symbol.iterator] = function(this: Set<unknown>) {
        if (this.size === 1 && this.has(fixedId)) ++scans;
        return iterate.call(this);
      };
      for (let i = 0; i < count; ++i)
        assert.deepEqual(ids(unconditional.prod.read(i / count)), ["plant-0"]);
      assert.equal(scans, 0);
      // The former per-read copy enumerates the same fixed membership.
      for (let i = 0; i < count; ++i) assert.ok(new Set(staticIds).has(fixedId));
      assert.equal(scans, count);
    } finally {
      Set.prototype[Symbol.iterator] = iterate;
    }
  }

  const timed = { path: ["terrain", "grove", "plant-0"] as const, iterations: [1, 0] };
  const fixed = { path: ["terrain", "grove", "plant-1"] as const, iterations: [1, 1] };
  const mixed = prepareFixture({
    states: [],
    bodies: [
      { id: "room", rig: { type: "reference", target: "environment", id: "room" } },
      { ...POST_BODY, replaces: { ...timed, from: { type: "instant", id: "pickup" } } },
      { ...POST_BODY, id: "second", replaces: fixed },
    ],
    placements: [plant("plant-0", 0, 0), plant("plant-1", 2, 1)],
    instances,
    motion: (base) => ({
      ...base,
      bodies: [{ ...base.bodies[0]!, pickup: 1 }, { ...base.bodies[0]!, id: "second" }],
      orders: [{ interval: base.interval, bodies: Int32Array.of(0, 1) }],
      replacements: [
        { ...timed, body: "post", ground: "room" },
        { ...fixed, body: "second", ground: "room" },
      ],
    }),
  });
  const before = mixed.prod.present(1, "left");
  assert.deepEqual(ids(before), ["plant-0"]);
  assert.deepEqual(ids(mixed.prod.present(1, "right")), []);
  assert.deepEqual(ids(mixed.prod.read(1.5)), []);
  assert.deepEqual(ids(mixed.prod.read(0.5)), ["plant-0"]);
  assert.deepEqual(ids(before), ["plant-0"]);
  assert.deepEqual(instances[0]!.transforms.map(({ id }) => id), ["plant-0", "plant-1"]);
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

test("a namesake body cannot lend its ground choices to another environment", () => {
  const states = [{ from: 0, choices: { '["room"]': { mood: "night" } } }];
  const other = { id: "room", rig: { type: "reference", target: "environment", id: "other" } };
  const shadow = prepareFixture({ bodies: [POST_BODY, other], states });
  const plain = prepareFixture({ bodies: [POST_BODY], states });
  assert.equal(environmentId(shadow.prod.read(0)), "room-day-dim");
  assert.equal(changes(shadow.prod.read(1)), false);
  assert.equal(environmentId(plain.prod.read(0)), "room-night-dim");
  assert.equal(environmentId(shadow.prod.read(0)), "room-day-dim");
});

test("intersects held material and image ownership with the trim and both sides of a layout cut", () => {
  const build = (start: number, missing = false, unordered = false, absent = false) => prepareFixture({
    trim: { start, duration: 2 - start },
    bodies: [POST_BODY, { id: "room", rig: { type: "reference", target: "environment", id: "room" } }],
    states: [{ from: 1, choices: { '["room"]': { mood: "night" } } }],
    placementsFor: (id) => !absent && id.includes("night") ? [{
      id: "sign", path: ["guide/one"], entryId: "sign", iterations: [], model: null, bounds: null,
      anchored: true, anchoredParts: [], frame: { position: { x: 0, y: 1, z: -4 }, rotation: IDENTITY_ROT },
    }] : [],
    draws: (_, id) => [{
      placement: "sign", model: {
        id, parts: [{ id: "face", material: "blue" }],
        materials: [...(missing && id.includes("night") ? [] : [{ id: "red" }]), { id: "blue" }],
        affordances: [{ id: "label", width: 1, depth: 1 }],
        images: id.includes("night") ? [{ id: "night.png" }] : [{ id: "sun.png" }],
      },
    } as unknown as IAutoMovieCompilerEnvironment.IDraw],
    shotExtra: {
      ...(start > 0 && { subjects: [{ id: "hero", frames: [], hard: null, dead: null,
        environment: [{ path: ["guide/one"] }] }] }),
      practicalSurfaces: [{ node: "sign", part: "face", keys: [
        { time: 0, material: "red" }, { time: 1.5, material: "blue" },
        ...(unordered ? [{ time: 0.75, material: "red" }] : []),
      ] }],
      surfaceGraphics: [{ node: "sign", surface: "label", keys: [{ time: 0, graphic: {
        emission: { kind: "printed" }, background: null,
        layers: [{ kind: "image", asset: "night.png", fit: "contain", x: 0, y: 0, width: 1, height: 1 }],
      } }] }],
    },
  });
  const full = build(0);
  const trim = build(1.25);
  function images({ prod }: typeof full) {
    assert.ok(prod instanceof ProductionReader);
    return [...(prod.plays.get("play-1")!.carriedImageIds?.get("sign") ?? [])];
  }
  assert.deepEqual(images(full), []);
  assert.deepEqual(images(trim), ["night.png"]);
  assert.deepEqual(trim.warnings.filter((f) => f.producer === "film.material" ||
    f.reason.includes("environment target")), []);
  for (const [second, side, expected] of [
    [1.5, "right", "blue"], [1.5, "left", "red"], [1, "right", "red"],
    [1, "left", "red"], [1.25, "right", "red"], [1.5, "right", "blue"],
  ] as const) {
    const result = full.prod.present(second, side);
    assert.ok(result.success && result.value.picture.type === "play");
    assert.equal(result.value.picture.view.practicalSurfaces[0]?.material, expected);
    assert.equal(result.value.picture.view.environment?.id, second === 1 && side === "left" ? "room-day-dim" : "room-night-dim");
  }
  for (const [fixture, index] of [[build(1.25, true), 0], [build(0, false, true), 2]] as const)
    assert.deepEqual(fixture.warnings.filter((f) => f.producer === "film.material")
      .map((f) => f.segments.slice(-4)), [["practicalSurfaces", 0, "keys", index]]);
  assert.equal(build(1.25, false, false, true).warnings
    .filter((f) => f.reason.includes("environment target")).length, 1);
  const cold = build(1.25);
  for (const reader of [trim.prod, cold.prod]) {
    const result = reader.read(0);
    assert.equal(environmentId(result), "room-night-dim");
    assert.ok(result.success && result.value.picture.type === "play");
    assert.equal(result.value.picture.view.practicalSurfaces[0]?.material, "red");
  }
});

test("a planting hole and shared prototype transforms retain enclosing occurrence masks", () => {
  const path = ["yard", "terrain", "plantings", "oaks"];
  const frame = { position: { x: 0, y: 0, z: -4 }, rotation: IDENTITY_ROT };
  const transforms = ["2", "7"].map((id) => ({
    id, prototype: "oak", translation: { x: Number(id), y: 0, z: 0 },
    rotation: IDENTITY_ROT, scale: { x: 1, y: 1, z: 1 },
  }));
  const selection = { path: ["yard", "terrain", "plantings", "oaks", "7"] as const, iterations: [0] };
  const fixture = prepareFixture({
    states: [],
    bodies: [{ id: "room", rig: { type: "reference", target: "environment", id: "room" } },
      { ...POST_BODY, replaces: selection }],
    placements: [0, 1].flatMap((parent) => transforms.map(({ id }) => ({
      id: parent + "/" + id, entryId: "yard", path: [...path, id], iterations: [parent],
      frame, model: null, bounds: null, anchored: false, anchoredParts: [],
    }))),
    instances: [0, 1].map((x) => ({ path, frame: { ...frame, position: { ...frame.position, x } },
      prototypes: [{ id: "oak", model: { id: "oak" } }], transforms })),
    motion: (base) => ({ ...base, replacements: [{ ...selection, body: "post", ground: "room" }] }),
  });
  for (const second of [1.5, 0, 1.5]) {
    const result = fixture.prod.read(second);
    assert.ok(result.success && result.value.picture.type === "play");
    assert.deepEqual(result.value.picture.view.instances?.map((set) => set.transforms.map((t) => t.id)),
      [["2"], ["2", "7"]]);
  }
  assert.deepEqual(transforms.map((t) => t.id), ["2", "7"]);
});

test("inspection uses the production push even after a different camera seek", () => {
  const { prod } = prepareFixture({
    states: [], bodies: [POST_BODY],
    shotExtra: { clearance: { type: "push", radius: 0.1,
      safe: { type: "point", point: { x: 0, y: 1, z: -1 } } } },
  });
  assert.ok(prod instanceof ProductionReader);
  const play = prod.plays.get("play-1")!;
  const station = play.pushes.find((p) => p.second === 0.5);
  assert.ok(station?.sweep);
  const sample = inspectSample(
    { target: "hero", check: "clearance" } as Parameters<typeof inspectSample>[0],
    {
      ...play,
      read(second, side, receipt) {
        const result = play.read(second, side, receipt);
        assert.ok(play.camera(0.25, "right").success);
        return result;
      },
      pushAt: () => assert.fail("inspection looked up a second station"),
    },
    { filmSecond: 0.5, productionSecond: 0.5, origin: { type: "start" } },
  );
  assert.equal(sample.sweep, station.sweep);
});

test("nested region bounds index literal segments with one placement pass", () => {
  for (const count of [8, 16]) {
    let visits = 0;
    const spaces = [["a"], ["a", "b"], ["a/b"],
      ...Array.from({ length: count }, (_, i) => [String(i)])].map((path) => ({ path }));
    const box = (x: number) => ({
      min: { x, y: 0, z: 0 }, max: { x: x + 1, y: 1, z: 1 },
    });
    const placements = Array.from({ length: count }, (_, i) => ({
      get path() {
        ++visits;
        return i === 0 ? ["a/b", "leaf"] : i === 1 ? ["a", "leaf"] : ["a", "b", "leaf"];
      },
      bounds: box(i),
    }));
    const regions = shotDemandBounds.collectEnvironmentRegions(
      { spaces, placements } as unknown as IAutoMovieCompiledEnvironment, null,
    );
    assert.deepEqual(regions, [
      { path: ["a"], bounds: { min: box(1).min, max: box(count - 1).max } },
      { path: ["a", "b"], bounds: { min: box(2).min, max: box(count - 1).max } },
      { path: ["a/b"], bounds: box(0) },
    ]);
    assert.equal(visits, count);
    visits = 0;
    const matching = spaces.map(({ path }) => placements.filter((placement) => {
      const candidate = placement.path;
      return path.every((part, i) => candidate[i] === part);
    }).length);
    assert.deepEqual(matching.slice(0, 3), [count - 1, count - 2, 1]);
    assert.equal(visits, spaces.length * count);
  }
});

test("one unbounded view disables frustum exclusion for the entire shot", () => {
  const bounds = shotDemandBounds.cameraFrustumWorldBounds;
  const view = {
    camera: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY_ROT },
    projection: { left: -1, right: 1, bottom: -1, top: 1, near: 1, far: 4 },
  } as Parameters<typeof bounds>[0][number];
  assert.deepEqual(bounds([view]), {
    min: { x: -4, y: -3, z: -4 }, max: { x: 4, y: 5, z: -1 },
  });
  for (const override of [{ near: 0 }, { far: 1 }, { right: NaN },
    { near: 0.1, far: Number.MAX_VALUE }, { far: Infinity }])
    assert.equal(bounds([view, { ...view, projection: { ...view.projection, ...override } }]), null);
});

test("sound follows the trimmed production clock through reverse seeks and cache eviction", () => {
  function sampler() {
    const { prod } = prepareFixture({
      states: [], bodies: [POST_BODY], trim: { start: 0.5, duration: 1 },
      motion: () => postMotion({ x: 0, y: 1, z: -4 }, { x: 1, y: 0, z: 0 }),
    });
    assert.ok(prod instanceof ProductionReader);
    return prepareProductionSoundSampler({
      production: prod, frameRate: { numerator: 24, denominator: 1 },
      speakers: [{ speaker: "voice", actor: "post", startFrame: 0, endFrame: 24 }],
    });
  }
  const warm = sampler();
  const retained = warm.bodyAt(["voice"], 0);
  for (const frame of [24, ...Array.from({ length: 24 }, (_, i) => 23 - i), 12, 0, 23, 24]) {
    const body = warm.bodyAt(["voice"], frame);
    const camera = warm.listenerAt(frame);
    if (frame === 24) {
      assert.equal(body, null);
      assert.equal(camera, null);
      continue;
    }
    assert.deepEqual(camera?.position, { x: 0, y: 1, z: 0 });
    assert.equal(body?.candidates.length, 1);
    assert.equal(body?.candidates[0]?.id, "post");
    assert.equal(body?.candidates[0]?.position.x, (12 + frame) / 24);
    if (frame % 6 === 0) assert.deepEqual(body, sampler().bodyAt(["voice"], frame));
  }
  assert.deepEqual(retained?.candidates[0]?.position, { x: 0.5, y: 1, z: -4 });
});

test("timed practical lights reuse flame sites across seeks without moving the rest table", () => {
  for (const count of [8, 16]) {
    const sites = new Map<string, number>();
    const placements = Array.from({ length: count }, (_, x) => ({
      id: "lamp-" + x, entryId: "lamp-" + x, path: ["lamp-" + x], iterations: [],
      frame: { position: { x, y: 0, z: 0 }, rotation: IDENTITY_ROT },
      model: null, bounds: null, anchored: false, anchoredParts: [],
    }));
    const lights = placements.map(({ id }, x) => ({
      practical: { entryId: id, affordanceId: "wick" },
      light: { type: "point", id: "light-" + x, intensity: 12,
        color: { r: 1, g: 0.8, b: 0.5, hex: null },
        transform: { translation: { x, y: 0.25, z: 0 }, rotation: IDENTITY_ROT, scale: { x: 1, y: 1, z: 1 } } },
    }));
    const selection = { path: ["lamp-0"] as const, iterations: [] };
    const fixture = prepareFixture({
      placements, lighting: { id: "set", lights },
      states: [{ from: 1, choices: { '["room"]': { mood: "night" } } }],
      bodies: [{ id: "room", rig: { type: "reference", target: "environment", id: "room" } },
        { ...POST_BODY, replaces: selection }],
      motion: (base) => ({
        ...base,
        environmentStates: [{ from: 1, choices: { '["room"]': { mood: "night" } } }],
        replacements: [{ ...selection, body: "post", ground: "room" }],
      }),
      draws: (_, layout) => placements.map(({ id, frame }) => ({
        placement: id, frame, model: { id, parts: [], materials: [],
          get affordances() {
            sites.set(layout, (sites.get(layout) ?? 0) + 1);
            return [{ id: "wick", frame: { translation: { x: 0, y: 0.25, z: 0 }, rotation: IDENTITY_ROT } }];
          },
        },
      } as unknown as IAutoMovieCompilerEnvironment.IDraw)),
      shotExtra: {
        flames: placements.map(({ id }, i) => ({
          id: "flame-" + i, node: id, emitter: "wick", light: "light-" + i,
          seed: i < 2 ? -1 : i, size: { radius: 0.02, height: 0.06 },
        })),
      },
    });
    assert.deepEqual(fixture.warnings.filter((f) => f.reason.includes("Invalid flame seed"))
      .map((f) => f.segments.slice(-2)), [[0, "seed"], [1, "seed"], [0, "seed"], [1, "seed"]]);
    assert.ok(fixture.prod instanceof ProductionReader);
    const play = fixture.prod.plays.get("play-1")!;
    assert.equal(sites.get("room-night-dim"), count);
    const initial = new Map(sites);
    for (const time of [1.5, 0, 1.5]) {
      const result = play.read(time);
      assert.ok(result.value?.lighting);
      const active = result.value.lighting.lights;
      assert.equal(active.length, count);
      assert.deepEqual(active[0]!.light.transform.translation, { x: 0, y: 1.25, z: -4 });
      assert.deepEqual(active[1]!.light.transform.translation, { x: 1, y: 0.25, z: 0 });
    }
    assert.deepEqual(sites, initial);
    assert.deepEqual(lights[0]!.light.transform.translation, { x: 0, y: 0.25, z: 0 });
  }
});

test("a rejected green key holds the last usable red across a trim until blue", () => {
  function build(green: boolean, malformed = false) {
    return prepareFixture({
      ...(malformed ? {} : { trim: { start: 1.25, duration: 0.75 } }),
      states: [{ from: 1, choices: { '["room"]': { mood: "night" } } }],
      bodies: [POST_BODY, { id: "room", rig: { type: "reference", target: "environment", id: "room" } }],
      draws: (_, id) => malformed && id.includes("day") ? [] : [{
        placement: "sign", model: {
          id, parts: [{ id: "face", material: "red" }],
          materials: ["red", "blue", ...(green ? ["green"] : [])].map((name) => ({ id: name })),
        },
      } as unknown as IAutoMovieCompilerEnvironment.IDraw],
      shotExtra: {
        practicalSurfaces: [{ node: "sign", part: "face", keys: [
          { time: malformed ? 0.25 : 0, material: "red" },
          { time: 0.5, material: "green" },
          ...(malformed ? [{ time: 0.375, material: "red" }] : []),
          { time: 1.5, material: "blue" },
        ] }],
      },
    });
  }
  function faults(fixture: ReturnType<typeof build>) {
    return fixture.warnings.filter((f) => f.producer === "film.material")
      .map((f) => f.segments.slice(f.segments.indexOf("practicalSurfaces")));
  }
  const old = build(false);
  assert.deepEqual(faults(old), [["practicalSurfaces", 0, "keys", 1]]);
  const edit = build(true);
  assert.deepEqual(faults(edit), []);
  for (const fixture of [old, edit, build(false), old]) {
    const held = fixture === edit ? "green" : "red";
    for (const [time, side, expected] of [
      [0.25, "right", "blue"], [0.25, "left", held], [0, "right", held],
      [0.75, "left", "blue"], [0.125, "right", held],
    ] as const) {
      const result = fixture.prod.present(time, side);
      assert.ok(result.success && result.value.picture.type === "play");
      assert.deepEqual(result.value.picture.view.practicalSurfaces,
        [{ node: "sign", part: "face", material: expected }]);
    }
  }
  // A missing target in the opening layout must not suppress structural faults.
  assert.deepEqual(faults(build(true, true)), [
    ["practicalSurfaces", 0], ["practicalSurfaces", 0, "keys", 2], ["practicalSurfaces", 0, "keys"],
  ]);
});

test("posed planting masks use the surviving parent and a refused set uses its rest owners", () => {
  const path = ["yard/one", "plantings", "oak"] as const;
  const selection = { path: [...path, "7"] as const, iterations: [1] };
  const frame = { position: { x: 0, y: 0, z: -4 }, rotation: IDENTITY_ROT };
  const transforms = ["2", "7"].map((id) => ({
    id, prototype: "oak", translation: { x: Number(id), y: 0, z: 0 },
    rotation: IDENTITY_ROT, scale: { x: 1, y: 1, z: 1 },
  }));
  const sets = [0, 1].map((x) => ({
    path, frame: { ...frame, position: { ...frame.position, x } },
    prototypes: [{ id: "oak", model: { id: "oak" } }], transforms,
  }));
  const placements = [0, 1].flatMap((parent) => transforms.map(({ id }) => ({
    id: parent + "/" + id, entryId: "yard/one", path: [...path, id], iterations: [parent],
    frame, model: null, bounds: null, anchored: false, anchoredParts: [],
  })));
  function build(refuse: boolean) {
    const calls: string[] = [];
    const { prod } = prepareFixture({
      states: [], placements,
      bodies: [{ id: "room", rig: { type: "reference", target: "environment", id: "room" } },
        { ...POST_BODY, replaces: selection }],
      motion: (base) => ({ ...base, replacements: [{ ...selection, body: "post", ground: "room" }] }),
      pose({ environment, states }) {
        assert.deepEqual(states?.map((state) => state.path), [selection.path]);
        calls.push("pose");
        return { success: true, value: {
          ...(environment as IAutoMovieCompiledEnvironment), key: "posed", placements: placements.slice(2),
        } };
      },
      instanceRead(stage) {
        calls.push(stage.key);
        if (stage.key !== "posed") return { success: true, value: sets };
        return refuse ? { success: false, value: null, errors: [
          filmFinding("environment.instances", "service", ["sets"], null,
            "Readable instances", "Missing posed set.", "Restore the set."),
        ] } : { success: true, value: sets.slice(1) };
      },
    });
    return { prod, calls };
  }
  const old = build(false);
  const broken = build(true);
  for (const reader of [old, broken, build(false), old]) {
    for (const time of [1.5, 0, 1.5]) {
      const result = reader.prod.read(time);
      assert.ok(result.success && result.value.picture.type === "play");
      const view = result.value.picture.view;
      assert.equal(view.environment?.key, "posed");
      assert.deepEqual(view.instances?.map((set) => [set.frame.position.x, set.transforms.map((t) => t.id)]),
        reader === broken ? [[0, ["2", "7"]], [1, ["2"]]] : [[1, ["2"]]]);
      assert.deepEqual((result.warnings ?? []).flatMap((f) => f.causes?.map((c) => c.reason) ?? []),
        reader === broken ? ["Missing posed set."] : []);
    }
    assert.deepEqual(reader.calls, ["k-room-day-dim", "pose", "posed"]);
  }
  assert.deepEqual(transforms.map(({ id }) => id), ["2", "7"]);
});

test("retained joint readers bind only the opening right and closing left layout", () => {
  const selection = { path: ["stand"] as const, iterations: [] };
  const states = [
    { from: 0.5, choices: { '["room"]': { mood: "night" } } },
    { from: 1.5, choices: { '["room"]': { mood: "day" } } },
  ];
  let closed = false;
  const bindings: string[] = [];
  const observations: string[] = [];
  const { prod } = prepareFixture({
    states, trim: { start: 0.5, duration: 1 },
    bodies: [{ id: "room", rig: { type: "reference", target: "environment", id: "room" } },
      { ...POST_BODY, replaces: selection }],
    placements: [{
      ...selection, id: "stand", entryId: "stand", anchored: false, anchoredParts: [],
      frame: { position: { x: 0, y: 1, z: -4 }, rotation: IDENTITY_ROT }, model: null, bounds: null,
    }],
    motion: (base) => ({ ...base, environmentStates: states,
      replacements: [{ ...selection, body: "post", ground: "room" }] }),
    pose: () => assert.fail("unprepared pose"),
    preparePose(stage, paths) {
      assert.equal(closed, false);
      assert.deepEqual(paths, [["stand"]]);
      bindings.push(stage.key);
      return (input) => {
        assert.deepEqual(input.states?.map((row) => row.path), [["stand"]]);
        observations.push(stage.key);
        return { success: true, value: stage };
      };
    },
  });
  closed = true;
  assert.deepEqual(bindings, ["k-room-night-dim"]);
  for (const [t, source] of [[1, 1.5], [0, 0.5], [-1, 0.5], [0.5, 1], [2, 1.5]] as const) {
    const layer = prod.layer("play-1", t);
    assert.ok(layer.success && layer.value);
    assert.equal(layer.value.view.environment?.key, "k-room-night-dim");
    assert.equal(layer.value.view.shotSecond, source);
  }
  assert.deepEqual(observations, ["k-room-night-dim"]);
});
