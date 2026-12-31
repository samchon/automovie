import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration, IAutoMovieModelPublication, IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { afterAll, test } from "vitest";

import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBand } from "./AutoMovieArchetypeBand";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());
const identity = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};
const TEST_SOURCE = { type: "estimate", reason: "core compiler contract fixture" } as const;

let cachedDoor: IAutoMovieModelPublication | undefined;
function door(): IAutoMovieModelPublication {
  cachedDoor ??= requireArchetypeFixture(
    compiler.model.compile({
      type: "model",
      id: "door-fixture",
      name: "door-fixture",
      draw: {
        family: "door",
        units: { force: "N" },
        bands: { force: AutoMovieArchetypeBand.value("N", 22, TEST_SOURCE) },
      },
      parts: [
        { id: "jamb", shape: { type: "box", width: 0.05, height: 2.0, depth: 0.1 }, surface: "wood" },
        { id: "leaf", shape: { type: "box", width: 0.9, height: 2.0, depth: 0.044 }, surface: "wood" },
      ],
      connections: [
        {
          parent: { part: "jamb", offset: { x: 0.025, y: 0, z: 0 } },
          child: { part: "leaf", offset: { x: -0.45, y: 0, z: 0 } },
        },
      ],
      joints: [
        {
          id: "hinge",
          kind: "hinge",
          at: { part: "jamb", offset: { x: 0.025, y: 0, z: 0 } },
          carries: ["leaf"],
          travel: 110,
        },
      ],
      sites: [
        {
          id: "pull",
          at: { part: "leaf", offset: { x: 0.35, y: 0, z: 0.05 } },
          length: 0.15,
          aperture: 0.02,
        },
      ],
      fragments: [{ id: "leaf-piece", parts: ["leaf"] }],
      physics: {
        mass: 28,
        material: "wood",
        outcome: { fracture: 500 },
      },
    }),
  );
  return cachedDoor;
}

test("publishes a visual declaration and reports a degenerate dimension", () => {
  const declaration: IAutoMovieModelDeclaration = {
    type: "model", id: "bar", name: "bar",
    draw: { family: "box", units: {} },
    parts: [{ id: "body", shape: { type: "box", width: 1, height: 2, depth: 3 } }],
    physics: null,
  };
  const { model } = requireArchetypeFixture(compiler.model.compile(declaration));
  assert.equal(model.id, "bar");
  assert.equal(model.parts.length, 1);
  assert.equal(model.properties, null);
  const faulty = compiler.model.compile({
    ...declaration,
    parts: [{ id: "body", shape: { type: "box", width: 0, height: 2, depth: 3 } }],
  });
  assert.ok(requireDrawnFaults(faulty).length > 0);
});

test("names available contacts and preserves the valid reader after unknown site input", () => {
  const model = door();
  const request = (id: string) => compiler.model.prepare(model, { tables: ["site"], sites: [id] });
  const reader = requireArchetypeFixture(request("pull"));
  const faulty = request("missing");
  assert.ok(!faulty.success);
  assert.match(JSON.stringify(faulty.errors), /pull/);
  const missing = reader.read({ type: "site", state: {}, id: "missing", placement: identity });
  assert.ok(!missing.success);
  assert.throws(() => requireArchetypeFixture(missing));
  assert.ok(reader.read({ type: "site", state: {}, id: "pull", placement: identity }).success);
});

test("maps handle endpoints and reports shares outside its length", () => {
  const model = door();
  const reader = requireArchetypeFixture(compiler.model.prepare(model, {
    tables: ["site", "distance"], sites: ["pull"],
  }));
  const contact = model.model.affordances.find(({ id }) => id === "pull")!;
  const { metres } = requireArchetypeFixture(reader.read({
    type: "distance", state: {}, from: { site: "pull", u: 0 }, to: { site: "pull", u: 1 },
  }));
  assert.ok(metres > 0 && Math.abs(metres - contact.length!) <= 1e-9);
  for (const u of [-1, 2]) {
    const invalid = reader.read({ type: "site", id: "pull", placement: identity, state: {}, u });
    assert.ok(!invalid.success);
    assert.throws(() => requireArchetypeFixture(invalid));
  }
});

test("moves a contact with the rigid placement of its model", () => {
  const model = door();
  const frame = model.model.affordances.find(({ id }) => id === "pull")!.frame;
  const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["site"], sites: ["pull"] }));
  const { frame: placed } = requireArchetypeFixture(reader.read({
    type: "site", id: "pull", state: {},
    placement: {
      ...identity, translation: { x: 10, y: 2, z: 5 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    },
  }));
  assert.ok(Math.abs(placed.translation.x - (10 + frame.translation.z)) <= 1e-9);
  assert.ok(Math.abs(placed.translation.y - (2 + frame.translation.y)) <= 1e-9);
  assert.ok(Math.abs(placed.translation.z - (5 - frame.translation.x)) <= 1e-9);
});

test("remembers absolute travel and preserves the rest state across an invalid pose", () => {
  const reader = requireArchetypeFixture(compiler.model.prepare(door(), {
    tables: ["pose", "state"], sites: [],
  }));
  const rest = requireArchetypeFixture(reader.read({ type: "pose", state: {} }));
  const state = { hinge: [30] };
  const posed = requireArchetypeFixture(reader.read({ type: "pose", state }));
  assert.deepEqual(posed.state.hinge, [30]);
  assert.deepEqual(requireArchetypeFixture(reader.read({ type: "state", state })).state.hinge, [30]);
  assert.deepEqual(rest.state.hinge, [0]);
  const faulty = reader.read({ type: "pose", state: { hinge: [179] } });
  const faults = requireDrawnFaults(faulty);
  assert.match(JSON.stringify(faults), /hinge/);
  assert.deepEqual(requireArchetypeFixture(reader.read({ type: "pose", state: {} })), rest);
});

test("lays a strap between the two moving ends and reports an unknown line", () => {
  const declaration: IAutoMovieModelDeclaration = {
    type: "model",
    id: "strap-fixture",
    name: "strap-fixture",
    draw: { family: "strap", units: {} },
    parts: [
      { id: "left", shape: { type: "cylinder", radius: 0.03, height: 0.05 } },
      { id: "right", shape: { type: "cylinder", radius: 0.03, height: 0.05 } },
    ],
    connections: [
      {
        parent: { part: "left", offset: { x: 0.3, y: 0, z: 0 } },
        child: { part: "right" },
      },
    ],
    lines: [
      {
        id: "strap",
        radius: 0.005,
        length: 0.3,
        from: { part: "left", offset: { x: 0.03, y: 0, z: 0 } },
        to: { part: "right", offset: { x: -0.03, y: 0, z: 0 } },
      },
    ],
    physics: {
      mass: 0.45,
      material: "leather",
    },
  };
  const model = requireArchetypeFixture(compiler.model.compile(declaration));
  assert.ok(model.model.spans.length > 0);
  const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["span"], sites: [] }));
  const span = (line: string) => reader.read({ type: "span", line, state: {} });
  assert.ok(requireArchetypeFixture(span(model.model.spans[0]!.id)).span.length > 0);
  const missing = span("missing");
  assert.ok(!missing.success && missing.errors.length > 0);
});

test("moves colliders in the same pose as the door leaf", () => {
  const reader = requireArchetypeFixture(compiler.model.prepare(door(), { tables: ["solids"], sites: [] }));
  const solids = (hinge: number) => requireArchetypeFixture(
    reader.read({ type: "solids", state: { hinge: [hinge] } }),
  ).solids;
  const rest = solids(0);
  const opened = solids(45);
  assert.ok(rest.length > 0);
  assert.equal(opened.length, rest.length);
  assert.notDeepEqual(opened, rest);
  assert.deepEqual(solids(0), rest);
});

test("agrees on the moving pull in a single-site and full-pose query", () => {
  const reader = requireArchetypeFixture(compiler.model.prepare(door(), {
    tables: ["site", "pose"], sites: ["pull"],
  }));
  const state = { hinge: [45] };
  const posed = requireArchetypeFixture(reader.read({ type: "pose", state }));
  const site = (id: string) => reader.read({ type: "site", state, id, placement: identity });
  assert.deepEqual(requireArchetypeFixture(site("pull")).frame,
    posed.affordances.find(({ id }) => id === "pull")!.frame);
  assert.ok(!site("missing").success);
});

test("reposes part frames while retaining identity, dimensions and original rest mass", () => {
  const publication = door();
  const model = publication.model;
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["repose"], sites: [] }));
  const transforms: Record<string, IAutoMovieTransform> = {};
  for (const { id, transform } of model.parts)
    if (transform) transforms[id] = {
      ...transform, translation: { ...transform.translation, x: transform.translation.x + 0.25 },
    };
  assert.ok(Object.keys(transforms).length > 0);
  const { model: reposed } = requireArchetypeFixture(reader.read({ type: "repose", contacts: {}, transforms }));
  assert.equal(reposed.id, model.id);
  assert.deepEqual(reposed.dimensions, model.dimensions);
  assert.deepEqual(reposed.properties, model.properties);
  assert.deepEqual(reposed.parts.map(({ id }) => id), model.parts.map(({ id }) => id));
  for (const { id, transform } of model.parts) {
    const next = reposed.parts.find((part) => part.id === id)!;
    if (transform) assert.ok(Math.abs(next.transform!.translation.x - (transform.translation.x + 0.25)) <= 1e-9);
  }
});

test("publishes carried inertia and pull resistance about the hinge axis", () => {
  const model = door();
  const axis = { joint: "hinge", channel: "travel" };
  const moment = requireArchetypeFixture(compiler.model.product(model, { type: "jointMoment", ...axis }));
  assert.ok(moment > 0);
  const resistance = requireArchetypeFixture(compiler.model.product(model, {
    type: "jointResistance", ...axis, force: model.model.dimensions.force!, site: "pull",
  }));
  assert.ok(resistance.inertia > 0 && resistance.frictionTorque >= 0);
  const faulty = compiler.model.product(model, { type: "jointMoment", ...axis, joint: "pull" });
  assert.ok(!faulty.success && faulty.errors.length > 0);
});

test("admits a small load and checks the lid's travel, reporting unknown ids", () => {
  const model = requireArchetypeFixture(
    compiler.model.compile({
      type: "model",
      id: "lidded-case-fixture",
      name: "lidded-case-fixture",
      draw: { family: "liddedCase", units: {} },
      parts: [
        { id: "floor", shape: { type: "box", width: 0.6, height: 0.02, depth: 0.4 } },
        { id: "lidBoard", shape: { type: "box", width: 0.6, height: 0.02, depth: 0.4 } },
      ],
      connections: [
        {
          parent: { part: "floor", offset: { x: 0, y: 0.4, z: 0 } },
          child: { part: "lidBoard" },
        },
      ],
      joints: [
        {
          id: "lid",
          kind: "hinge",
          at: {
            part: "floor",
            offset: { x: 0, y: 0.4, z: -0.2 },
          },
          carries: ["lidBoard"],
          travel: 110,
        },
      ],
      sites: [
        {
          id: "inside",
          at: { part: "floor", offset: { x: 0, y: 0.01, z: 0 } },
          width: 0.56,
          depth: 0.36,
          height: 0.38,
        },
      ],
      physics: {
        mass: 10.5,
        material: "wood",
      },
    }),
  );
  const reader = requireArchetypeFixture(compiler.model.prepare(model, {
    tables: ["cavity", "sweep"], sites: ["inside"],
  }));
  const cavity = (id: string) => reader.read({
    type: "cavity", id, state: {}, transfer: null,
    load: {
      id: "book", pose: { position: identity.translation, rotation: identity.rotation },
      shapes: [{
        id: "page", material: "paper", kind: "box", halfExtents: { x: 0.1, y: 0.025, z: 0.075 },
        transform: { position: { x: 0, y: 0.025, z: 0 }, rotation: identity.rotation },
      }],
    },
  });
  assert.ok(requireArchetypeFixture(cavity("inside")).room.height > 0);
  const sweep = (joint: string) => reader.read({
    type: "sweep", start: { [joint]: [0] }, end: { [joint]: [90] }, obstacles: [],
  });
  assert.equal(requireArchetypeFixture(sweep("lid")).phase, null);
  assert.ok(!cavity("missing").success);
  assert.ok(!sweep("missing").success);
});

test("reads a declared surface and reports absent material and friction records", () => {
  const model = door();
  const part = model.model.parts[0]!.id;
  const surface = compiler.model.product(model, { type: "surface", part });
  if (model.model.surfaces[part] === undefined) assert.ok(!surface.success);
  else assert.equal(requireArchetypeFixture(surface), model.model.surfaces[part]);
  assert.ok(!compiler.model.product(model, { type: "surface", part: "missing" }).success);
  const faulty = compiler.model.product(model, { type: "friction", part: "missing", against: "wood" });
  assert.ok(!faulty.success && faulty.errors.length > 0);
});

test("breaks the leaf above its calibrated energy and leaves it intact below", () => {
  const reader = requireArchetypeFixture(compiler.model.prepare(door(), { tables: ["broken"], sites: [] }));
  const strike = (energy: number, z: number) => requireArchetypeFixture(reader.read({
    type: "broken", state: {}, hit: { energy, momentum: { x: 0, y: z ? 0 : 1, z } },
  })).split;
  assert.equal(strike(1, 0), null);
  const hit = strike(1e6, 2)!;
  assert.ok(hit.remainder !== null || hit.fragments.length > 0);
  assert.ok(Number.isFinite(hit.velocity.x) && Number.isFinite(hit.angularVelocity.x));
});

test("reads the moment of inertia about a model-space line", () => {
  assert.ok(requireArchetypeFixture(compiler.model.product(door(), {
    type: "moment", point: { x: 0, y: 0, z: 0 }, direction: { x: 1, y: 0, z: 0 },
  })) > 0);
});

test("publishes a generated articulated scene in a stable frame", () => {
  const model = door();
  const scene = requireArchetypeFixture(compiler.model.product(model, { type: "scene" }));
  const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["site"], sites: ["pull"] }));
  assert.ok(reader.joints.length > 0);
  assert.equal(scene.origin, "generated");
  assert.equal(scene.asset, null);
  assert.ok(model.model.masses !== null);
  const frame = model.model.affordances.find(({ id }) => id === "pull")!.frame;
  const site = requireArchetypeFixture(reader.read({ type: "site", id: "pull", state: {}, placement: identity }));
  assert.deepEqual(site.frame.translation, frame.translation);
});

test("ships declarations depending only on @automovie/interface in runtime source", () => {
  const root: string = path.resolve(__dirname, "../../..");
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, "package.json"), "utf8"),
  ) as { dependencies?: Record<string, string> };
  assert.deepEqual(Object.keys(manifest.dependencies ?? {}), ["@automovie/interface"]);

  const violations: string[] = [];
  function walk(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full: string = path.join(dir, entry.name);
      const rel: string = path.relative(path.join(root, "src"), full).replaceAll("\\", "/");
      if (entry.isDirectory()) {
        if (rel === "executable" || rel === "internal/test") continue;
        walk(full);
        continue;
      }
      if (!entry.name.endsWith(".ts") || entry.name.endsWith(".test.ts")) continue;
      const content: string = fs.readFileSync(full, "utf8");
      const matches = content.matchAll(/from\s+["'](@automovie\/[^"']+)["']/gu);
      for (const match of matches)
        if (match[1] !== "@automovie/interface")
          violations.push(`${rel}: ${match[1]}`);
    }
  }
  walk(path.join(root, "src"));
  assert.deepEqual(violations, []);
});
