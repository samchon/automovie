import {
  AutoMovieGeometryMeshBuildingOperations as Mesh,
  AutoMovieGeometryMeshInspectionOperations as Inspection,
  AutoMovieGeometryModel,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPublication,
  IAutoMoviePartLeaf,
  IAutoMoviePartSeam,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../internal/test/archetypes/assertNear";
import { assertTriple } from "../internal/test/archetypes/assertTriple";
import type { IPartFixture } from "../internal/test/archetypes/IPartFixture";
import { openPartFixture } from "../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture as take } from "../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeSketch as Sketch } from "../models/core/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeContact as Contact } from "../primitives/AutoMovieArchetypeContact";
import { AutoMovieArchetypeShell as Shell } from "./AutoMovieArchetypeShell";

const port = (y: number) => ({
  frame: { xyz: [0, y, 0], xyzw: [0, 0, 0, 1] }, accepts: "both",
} as const);

function section(half: number, kg: number): IAutoMoviePartLeaf {
  const outline = [
    { point: [-0.125, -0.0625], corner: true, mark: "a" },
    { point: [0.125, -0.0625], corner: true, mark: "b" },
    { point: [0.125, 0.0625], corner: true, mark: "c" },
    { point: [-0.125, 0.0625], corner: true, mark: "d" },
  ] as const;
  const sections = [{ station: -half, outline }, { station: half, outline }];
  const drawing = Sketch.loft(sections.map(({ station, outline }) => Sketch.section(station, outline)));
  const profile = { ...drawing, loops: [{ name: "outer", sections }] };
  const rim = {
    feature: "drawing", profile, loop: "outer", strip: 0, cap: "remove", material: "wood", uv: "split",
  } as const;
  return A.leaf({
    element: {
      shape: { type: "box", width: 0.25, height: 2 * half, depth: 0.125 },
      material: "wood", color: "#987654", roughness: 0.6, weight: { type: "measured", kg },
    },
    ports: { foot: port(-half), head: port(half) },
    sites: { rim: Contact.of({ frame: port(half).frame, shape: { type: "edge", length: 0.25 } }) },
    drawing,
    boundaries: { lower: { ...rim, end: "first" }, upper: { ...rim, end: "last" } },
  });
}

const body = section(0.125, 2);
const panel = section(0.0625, 1);
const foot = {
  part: panel, demand: { mount: "head" }, at: A.ref("case", "foot"),
  publish: { ports: { floor: "foot" } },
};
const lid = {
  part: panel, demand: { mount: "foot" }, at: A.ref("case", "head"),
  publish: { ports: { top: "head" }, sites: { handle: "rim" } },
};
const bottom = A.seam(A.ref("foot", "upper"), A.ref("case", "lower"), { continuity: "G0", distance: 0 });
const top = A.seam(A.ref("case", "upper"), A.ref("lid", "lower"), { continuity: "G0", distance: 0 });
const tangent = A.seam(top.a, top.b, { continuity: "G1", distance: 0, angle: 0 });
const slide = { type: "slide", range: [0, 0.25] } as const;

function shell(
  seams: readonly IAutoMoviePartSeam[],
  cover: Shell.IInput["panels"][string] = lid,
): IAutoMoviePartUse {
  return A.use(Shell.part({
    base: "case", body: A.use(body),
    panels: { foot, lid: cover },
    publish: { ports: { shoulder: A.ref("case", "head") }, sites: { seat: A.ref("case", "rim") } },
    seams,
  }), { detail: "high" });
}

function edges(fixture: IPartFixture, source: string | IAutoMovieModelPublication, sites: string[]) {
  const model = typeof source === "string"
    ? take(fixture.compiler.model.compile({ target: "part-model", id: source }))
    : source;
  const reader = take(fixture.compiler.model.prepare(model, { tables: ["pose"], sites }));
  return (state: Record<string, number[]>) => {
    const posed = take(reader.read({ type: "pose", state }));
    return (name: string) => {
      const edge = posed.affordances.find(({ id }) => id === name);
      assert.ok(edge?.surface?.type === "line", name);
      assert.deepEqual(edge.surface.points.map(({ x }) => x), [-0.125, 0.125]);
      const { x, y, z } = edge.frame.translation;
      return [x, y, z] as const;
    };
  };
}

function piece(model: IAutoMovieModel, name: string): IAutoMovieMesh {
  const part = model.parts.find(({ id }) => id.startsWith(name + ":"));
  assert.ok(part?.geometry.type === "mesh", name);
  return Mesh.transformMesh(part.geometry.mesh, part.transform ?? {});
}

function closed(mesh: IAutoMovieMesh, volume: number): void {
  const surface = Inspection.inspectMeshTopology(mesh);
  assert.equal(surface.boundaryEdges, 0);
  assert.equal(surface.nonManifoldEdges, 0);
  assert.equal(surface.degenerate, 0);
  assert.equal(surface.watertight, true);
  assertNear(surface.volume, volume, "volume enclosed by the drawings");
}

/** The walls continue through both seams in the same four planes. Only the outer ends have caps. */
function joinedBox(pieces: IAutoMovieMesh[]): void {
  const mesh = Mesh.mergeMeshes(pieces);
  closed(mesh, 1 / 64);
  const { positions, indices } = mesh;
  const faces = [0.125, 0.25, 0.0625];
  for (let i = 0; i < (indices?.length ?? positions.length / 3); i += 3) {
    const vertices = [i, i + 1, i + 2].map((index) => 3 * (indices?.[index] ?? index));
    const exterior = faces.some((extent, axis) =>
      [-extent, extent].some((plane) =>
        vertices.every((start) => Math.abs(positions[start + axis]! - plane) < 1e-9)));
    assert.ok(exterior, "a triangle leaves the six outer planes at face " + i / 3);
  }
}

test("shell seams open just the mating caps and leave the three physical sections intact", () => {
  const high = shell([bottom, top]);
  const fixture = openPartFixture({
    joined: high, separate: shell([]), low: A.use(high.part), smooth: shell([bottom, tangent]),
  });
  try {
    const { compiler } = fixture;
    const joined = take(compiler.parts.appearance("joined"));
    const separate = take(compiler.parts.appearance("separate"));
    const low = take(compiler.parts.appearance("low"));
    assert.deepEqual(low.parts.map(({ geometry }) => geometry.type), ["primitive", "primitive", "primitive"]);
    const names = ["foot", "case", "lid"];
    const meshes = names.map((name) => piece(joined, name));
    for (const [index, name] of names.entries()) {
      const alone = piece(separate, name);
      closed(alone, name === "case" ? 1 / 128 : 1 / 256);
      const { boundaryEdges } = Inspection.inspectMeshTopology(meshes[index]!);
      assert.ok(boundaryEdges > 0, name + " still has its interior cap");
    }
    joinedBox(meshes);
    const physical = (id: string) => {
      const ref = { type: "reference", target: "part-model", id } as const;
      return {
        solids: take(compiler.model.product(ref, { type: "solids" })),
        mass: take(compiler.model.product(ref, { type: "properties" })),
        sites: take(compiler.model.product(ref, { type: "affordances" })),
        ends: ["floor", "shoulder", "top"].map((name) => fixture.port(id, name)),
      };
    };
    const original = physical("low");
    assert.equal(original.mass?.mass, 4);
    assert.deepEqual(original.ends.map(({ at }) => at), [[0, -0.25, 0], [0, 0.125, 0], [0, 0.25, 0]]);
    assert.deepEqual(physical("separate"), original);
    assert.deepEqual(physical("joined"), original);
    const smooth = take(compiler.parts.appearance("smooth"));
    joinedBox(names.map((name) => piece(smooth, name)));
    assert.deepEqual(physical("smooth"), original);
  } finally {
    fixture.close();
  }
});

test("shell seam failures identify both bad ends and leave an independent join closed", () => {
  const broken = [
    { ...top, a: A.ref("case", "missing") },
    { ...top, b: A.ref("lid", "missing") },
    { ...top, policy: { continuity: "G1", distance: 0, angle: -1 } },
    { ...top, policy: { continuity: "G0", distance: -0.001 } },
  ] as const;
  const fixture = openPartFixture({ faulty: shell([bottom, ...broken]), valid: shell([bottom]) });
  try {
    const result = fixture.compiler.parts.appearance("faulty");
    assert.equal(result.success, false);
    assert.deepEqual(result.warnings ?? [], []);
    assert.deepEqual(result.errors.map((error) => {
      assert.equal(error.domain, "compiler");
      return [error.producer, error.kind, error.segments, error.value];
    }), [
      ["model.drawing", "reference", ["root", "seams", 1], "a"],
      ["model.drawing", "reference", ["root", "seams", 2], "b"],
      ["model.drawing", "range", ["root", "seams", 3, "policy", "angle"], -1],
      ["model.drawing", "range", ["root", "seams", 4, "policy", "distance"], -0.001],
    ]);
    assert.ok(result.value);
    const control = take(fixture.compiler.parts.appearance("valid"));
    assert.deepEqual(result.value.parts, control.parts);
    closed(piece(result.value, "lid"), 1 / 256);
    closed(Mesh.mergeMeshes([piece(result.value, "foot"), piece(result.value, "case")]), 3 / 256);
  } finally {
    fixture.close();
  }
});

test("shell refuses a visual weld to a moving or low detail lid without losing its travel or drawing", () => {
  const moving = { ...lid, joint: slide, joinName: "lift" };
  const mixed = { ...lid, part: A.use(panel, { detail: "low" }) };
  const fixture = openPartFixture({
    moving: shell([top], moving), free: shell([], moving),
    mixed: shell([top], mixed), plain: shell([], mixed),
  });
  try {
    for (const [id, control, kind, value] of [
      ["moving", "free", "unsupported", "lift"],
      ["mixed", "plain", "conflict", "high/low"],
    ] as const) {
      const result = fixture.compiler.parts.appearance(id);
      assert.equal(result.success, false);
      assert.deepEqual(result.warnings ?? [], []);
      assert.deepEqual(result.errors.map((error) => {
        assert.equal(error.domain, "compiler");
        return [error.producer, error.kind, error.segments, error.value];
      }), [["model.drawing", kind, ["root", "seams", 0], value]]);
      assert.ok(result.value);
      assert.deepEqual(result.value.parts, take(fixture.compiler.parts.appearance(control)).parts);
      closed(piece(result.value, "case"), 1 / 128);
    }
    const compiled = fixture.compiler.model.compile({ target: "part-model", id: "moving" });
    assert.equal(compiled.success, false);
    assert.deepEqual(compiled.errors.map(({ producer, kind, segments, value }) => [producer, kind, segments, value]),
      [["model.drawing", "unsupported", ["root", "seams", 0], "lift"]]);
    assert.ok(compiled.value);
    const at = edges(fixture, compiled.value, ["handle", "seat"]);
    for (const lift of [0, 0.125, 0.25]) {
      const edge = at({ lift: [lift] });
      assertTriple(edge("handle"), [0, 0.25 + lift, 0], "lid edge");
      assertTriple(edge("seat"), [0, 0.125, 0], "stationary rim");
      assertTriple(fixture.port("moving", "floor", { lift }).at, [0, -0.25, 0], "fixed foot");
    }
  } finally {
    fixture.close();
  }
});

test("shell cover choice removes its dependents and reassembly takes the new size and mass", () => {
  const optional = shell([bottom, top], {
    ...lid, joint: slide, joinName: "lift",
    part: A.use(panel, { when: { axis: "cover", option: "fitted" } }),
  });
  const choose = (value: string): IAutoMoviePartUse => ({
    ...optional,
    draw: { family: "box", units: {}, choices: { cover: { value, options: { fitted: {}, off: {} } } } },
  });
  const fixture = openPartFixture({ box: choose("fitted"), loose: panel });
  const { compiler } = fixture;
  const request = { ports: ["top"], controls: ["lift"] };
  try {
    const mounted = take(compiler.parts.prepare("box", request));
    try {
      assert.equal(fixture.weigh("box").mass, 4);
      assert.deepEqual([...fixture.sites("box")].sort(), ["handle", "seat"]);
      const floor = fixture.port("box", "floor");
      const shoulder = fixture.port("box", "shoulder");
      assert.equal(take(compiler.update(A.model("box", choose("off")))), true);
      const absent = compiler.parts.prepare("box", request);
      assert.equal(absent.success, false);
      assert.equal(absent.value, null);
      assert.deepEqual(absent.errors.map((error) => {
        assert.equal(error.domain, "compiler");
        return [error.producer, error.kind, error.segments, error.value];
      }), [
        ["model.prepare", "reference", ["controls", 0], "lift"],
        ["model.prepare", "reference", ["ports", 0], "top"],
      ]);
      assert.deepEqual(fixture.sites("box"), ["seat"]);
      assert.equal(fixture.weigh("box").mass, 3);
      assert.equal(fixture.weigh("loose").mass, 1);
      assert.deepEqual(fixture.sites("loose"), ["rim"]);
      assertTriple(fixture.port("loose", "head").at, [0, 0.0625, 0], "local panel frame");
      assert.deepEqual(fixture.port("box", "floor"), floor);
      assert.deepEqual(fixture.port("box", "shoulder"), shoulder);
      const open = take(compiler.parts.appearance("box"));
      assert.equal(open.parts.length, 2);
      closed(Mesh.mergeMeshes([piece(open, "case"), piece(open, "foot")]), 3 / 256);
      const replacement = shell([bottom, top], { ...lid, part: section(0.125, 3) });
      assert.equal(take(compiler.update(A.model("box", replacement))), true);
      assert.equal(fixture.weigh("box").mass, 6);
      assert.deepEqual([...fixture.sites("box")].sort(), ["handle", "seat"]);
      assertTriple(edges(fixture, "box", ["handle"])({})("handle"), [0, 0.375, 0], "replacement handle");
      assert.deepEqual(fixture.port("box", "floor"), floor);
      const rejoined = take(compiler.parts.appearance("box"));
      closed(Mesh.mergeMeshes(["foot", "case", "lid"].map((name) => piece(rejoined, name))), 5 / 256);
      const old = take(mounted.pose({ lift: 0.25 }));
      assert.deepEqual(old.ports.top!.xyz, [0, 0.5, 0]);
    } finally {
      mounted.close();
    }
  } finally {
    fixture.close();
  }
});

test("shell carries a separate cover only between pickup and release and transfers the offset velocity", () => {
  const collar = A.leaf({
    ...panel,
    ports: {
      pin: port(-0.0625),
      catch: { accepts: "support", frame: { xyz: [0.125, 0.0625, 0], xyzw: [0, 0, 0, 1] } },
    },
  });
  const housing = Shell.part({
    base: "case", body,
    panels: { collar: {
      part: collar, at: A.ref("case", "head"), demand: { mount: "pin" },
      joint: { type: "hinge", range: [0, 180] }, joinName: "turn",
      publish: { ports: { socket: "catch" } },
    } },
  });
  const cover = A.leaf({
    ...panel,
    ports: { hook: { accepts: "base", frame: { xyz: [-0.0625, -0.0625, 0], xyzw: [0, 0, 0, 1] } } },
  });
  const fixture = openPartFixture({ housing, cover });
  const start = (x: number, y: number) => ({
    in: { type: "world" },
    place: { position: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  } as const);
  try {
    const play = take(fixture.compiler.parts.scene({
      space: { type: "space", id: "bench", places: [] },
      bodies: [
        { id: "stand", fixed: true, rig: { type: "reference", target: "part-model", id: "housing" },
          start: start(0, 0) },
        { id: "lid", rig: { type: "reference", target: "part-model", id: "cover" },
          start: start(0.1875, 0.3125) },
      ],
      body: "stand", request: { ports: ["socket"], controls: ["turn"] },
      seconds: 1, gravity: { x: 0, y: 0, z: 0 }, bindings: [],
      tolerance: { distance: 0.00001, angle: 0.001, time: 0.0001 },
      statements: [{ type: "group", id: "cycle", statements: [
        { type: "instant", id: "pickup", at: { type: "second", second: 0.25 } },
        { type: "instant", id: "release", at: { type: "second", second: 0.75 } },
        { type: "instant", id: "end", at: { type: "second", second: 1 } },
        { type: "keys", id: "spin", body: "stand", pace: { type: "keyed" }, keys: [
          { at: { type: "instant", id: "pickup" }, values: [{ of: "turn", value: 0, rate: 0 }] },
          { at: { type: "instant", id: "release" }, values: [{ of: "turn", value: 90, rate: 180 }] },
          { at: { type: "instant", id: "end" }, values: [{ of: "turn", value: 135, rate: 180 }] },
        ] },
      ] }],
      attachments: [{
        during: { type: "interval", from: { type: "instant", id: "cycle/pickup" },
          to: { type: "instant", id: "cycle/release" } },
        support: { body: "stand", port: "socket" }, base: { body: "lid", port: "hook" },
      }],
    }));
    try {
      const world = (second: number, side?: "left" | "right") => take(play.world("lid", second, side));
      const free = world(1);
      const before = world(0.25, "left");
      const picked = world(0.25);
      assert.equal(before.support, undefined);
      assert.equal(picked.support, "stand");
      assert.deepEqual(picked, world(0.25, "right"));
      for (const pose of [before, picked]) {
        assertTriple(pose.frame.xyz, [0.1875, 0.3125, 0], "aligned hook");
        assertTriple(pose.metresPerSecond, [0, 0, 0], "pickup at rest");
        assertTriple(pose.radiansPerSecond, [0, 0, 0], "no initial spin");
      }
      assert.equal(world(0.5).support, "stand");
      assertTriple(take(play.sample(0.75)).ports.socket!.xyz, [0, 0.25, -0.125], "socket at release");
      const held = world(0.75, "left");
      const released = world(0.75);
      assert.equal(held.support, "stand");
      assert.equal(released.support, undefined);
      assert.deepEqual(released, world(0.75, "right"));
      // The socket turns at 1/8 m from the axis and the cover centre is another 1/16 m out.
      const speed = 3 * Math.PI / 16;
      for (const pose of [held, released]) {
        assertTriple(pose.frame.xyz, [0, 0.3125, -0.1875], "quarter turn");
        const [x, y, z, w] = pose.frame.xyzw;
        assertTriple([x, y * w, z], [0, 0.5, 0], "orientation at release");
        assertTriple(pose.metresPerSecond, [-speed, 0, 0], "tangential velocity");
        assertTriple(pose.radiansPerSecond, [0, Math.PI, 0], "angular velocity");
      }
      assert.equal(free.support, undefined);
      assertTriple(free.frame.xyz, [-speed / 4, 0.3125, -0.1875], "quarter second of free travel", 1e-5);
      assertTriple(free.metresPerSecond, [-speed, 0, 0], "free translation");
      assertTriple(free.radiansPerSecond, [0, Math.PI, 0], "free rotation");
    } finally {
      play.close();
    }
  } finally {
    fixture.close();
  }
});

test("shell keyed covers travel along opposite socket axes and retain their mapped contacts on reordering", () => {
  const right = A.ref("wall", "east");
  const left = A.ref("wall", "west");
  const socket = (sign: number) => ({
    frame: { xyz: [sign * 0.125, 0, 0], xyzw: [0, 0, -sign * Math.SQRT1_2, Math.SQRT1_2] },
    accepts: "support",
  } as const);
  const wall = A.leaf({ ...body, ports: { east: socket(1), west: socket(-1) } });
  const pair = (copies: Readonly<Record<string, typeof left>>) => Shell.part({
    base: "wall", body: wall,
    panels: { cover: {
      at: { copies }, joint: slide, joinName: "open",
      part: A.use(panel, { slot: { names: { ports: { pin: "foot", edge: "head" }, sites: { line: "rim" } } } }),
      demand: { mount: "pin", sites: { line: { surface: "line" } }, maxSize: { x: 0.25, y: 0.125 } },
      publish: { ports: { end: "edge" }, sites: { grip: "line" } },
    } },
  });
  const fixture = openPartFixture({
    first: pair({ a: right, b: left }), second: pair({ b: left, a: right }), empty: pair({}),
  });
  try {
    for (const id of ["first", "second"]) {
      assert.equal(fixture.weigh(id).mass, 4);
      assert.deepEqual([...fixture.sites(id)].sort(), ["grip-a", "grip-b"]);
      const at = edges(fixture, id, ["grip-a", "grip-b"]);
      for (const [a, b] of [[0, 0.25], [0.125, 0], [0.25, 0.125]] as const) {
        const state = { "open-a": a, "open-b": b };
        const contact = at({ "open-a": [a], "open-b": [b] });
        for (const [key, sign, travel] of [["a", 1, a], ["b", -1, b]] as const) {
          const edge = fixture.port(id, "end-" + key, state);
          assertTriple(edge.at, [sign * (0.25 + travel), 0, 0], key + " position");
          assertTriple(edge.out, [sign, 0, 0], key + " normal");
          assertTriple(edge.along, [0, -sign, 0], key + " edge");
          assertTriple(contact("grip-" + key), edge.at, "contact follows " + key);
        }
      }
    }
    assert.equal(fixture.weigh("empty").mass, 2);
    assert.deepEqual(fixture.sites("empty"), []);
  } finally {
    fixture.close();
  }
});

test("shell reports the incompatible site and excess thickness while keeping both covers at their mounts", () => {
  const oversize = section(0.125, 3);
  const result = AutoMovieGeometryModel.assemblePart({
    id: "box",
    root: shell([bottom], {
      ...lid, part: oversize,
      demand: { mount: "foot", sites: { rim: { surface: "patch" } }, maxSize: { y: 0.125 } },
    }),
  });
  assert.equal(result.success, false);
  assert.deepEqual(result.warnings ?? [], []);
  const at = ["root", "uses", "lid", "slot", "demand"];
  assert.deepEqual(result.errors.map(({ producer, kind, segments, value }) => [producer, kind, segments, value]), [
    ["model.assembly", "conflict", [...at, "sites", "rim", "surface"], "line"],
    ["model.assembly", "range", [...at, "maxSize", "y"], 0.25],
  ]);
  const accepted = take(AutoMovieGeometryModel.assemblePart({
    id: "box", root: shell([bottom], { ...lid, part: oversize }),
  }));
  assert.ok(result.value);
  assert.deepEqual(result.value.model.parts, accepted.model.parts);
  assert.deepEqual(result.value.sites, accepted.sites);
  assert.deepEqual(result.value.ports, accepted.ports);
  assert.equal(result.value.ports.floor!.restFrame.translation.y, -0.25);
  assert.equal(result.value.sites.handle!.restFrame.translation.y, 0.375);
});

test("shell allocates the remaining mass to a rotating cap and publishes its latch and rolling edge", () => {
  const cap = A.leaf({
    element: {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.0625 }, { y: 0.125, outer: 0.0625 }] },
      material: "wood", color: "#987654", roughness: 0.6, weight: { type: "allocated" },
    },
    ports: {
      pin: port(0),
      edge: { accepts: "both", frame: { xyz: [0.0625, 0.0625, 0], xyzw: [0, 0, 0, 1] } },
    },
  });
  const build = (totalKg: number) => Shell.part({
    base: "case", body,
    panels: { cap: {
      part: cap, demand: { mount: "pin" }, at: A.ref("case", "head"),
      joint: { type: "hinge", range: [0, 180] }, joinName: "twist",
      publish: { ports: { mark: "edge" } },
    } },
    publish: {
      totalKg,
      bands: { rim: {
        at: A.ref("cap", "pin"), axis: { joint: "twist" }, radius: A.ref("cap", "edge"),
        interval: [0, 0.125], material: "wood", coaxialGap: 0, coaxialAngle: 0,
      } },
      controls: { catch: { channel: "lock" } },
      rig: {
        channels: [{ id: "lock", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
        couplings: [{
          type: "latch", id: "stop", locked: { of: "twist" }, by: { of: "lock" }, free: { least: 0, most: 0.5 },
        }],
      },
    },
  });
  const part = build(4);
  const { bands } = take(AutoMovieGeometryModel.assemblePart({ id: "box", root: A.use(part) }));
  const band = bands.rim!;
  assert.equal(band.joint, "twist");
  assert.equal(band.radius, 0.0625);
  assert.equal(band.width, 0.125);
  assert.equal(band.restFrame.translation.y, 0.125);
  assert.deepEqual(band.axisInLink, { x: 0, y: 1, z: 0 });
  const fixture = openPartFixture({ box: part, heavy: build(6) });
  try {
    for (const [id, mass, y] of [["box", 4, 0.09375], ["heavy", 6, 0.125]] as const) {
      const measured = fixture.weigh(id);
      assertNear(measured.mass, mass, "mass budget");
      assertTriple(measured.centre, [0, y, 0], "cap takes the residual");
    }
    const reader = take(fixture.compiler.parts.prepare("box", { ports: ["mark"], controls: ["catch", "twist"] }));
    try {
      const from = { catch: 1, twist: 90 };
      const refused = reader.pose({ catch: 1, twist: 180 }, from);
      assert.equal(refused.success, false);
      assert.deepEqual(refused.errors.map((error) => {
        assert.equal(error.domain, "compiler");
        return [error.producer, error.kind, error.segments, error.value];
      }), [["model.reader", "conflict", ["values", "twist"], 180]]);
      assert.ok(refused.value);
      assert.equal(refused.value.values.twist, 90);
      assertTriple(refused.value.ports.mark!.xyz, [0, 0.1875, -0.0625], "held edge");
      assert.deepEqual(refused.value, take(reader.pose(from, from)));
      for (const [twist, x] of [[0, 0.0625], [180, -0.0625]] as const) {
        const turn = take(reader.pose({ catch: 0.5, twist }, { catch: 0.5, twist: 90 }));
        assertTriple(turn.ports.mark!.xyz, [x, 0.1875, 0], "released edge");
      }
    } finally {
      reader.close();
    }
  } finally {
    fixture.close();
  }
});
