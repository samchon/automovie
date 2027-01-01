import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartAssembly, IAutoMoviePartModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCourse } from "../../../../templates/mechanisms/AutoMovieArchetypeCourse";
import { AutoMovieArchetypeBanknote } from "../../../../templates/props/AutoMovieArchetypeBanknote";

const DEFINITION_EVENTS = [
  "partModel.compile",
  "partModel.forms",
  "partModel.drawing",
  "partModel.bind",
  "partModel.assembleUseStructure",
] as const;
const PLACEMENT_EVENTS = ["partModel.assembleUse", "partModel.assemblePart"] as const;
const SPACING = 0.2;

function frame(x: number) {
  return { xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] } as const;
}

function sharedRack(count: number): IAutoMoviePartModel {
  return AutoMovieArchetypePart.model("rack", AutoMovieArchetypePart.use(AutoMovieArchetypePart.assemble({
    base: "floor",
    uses: {
      floor: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({})),
      unit: AutoMovieArchetypePart.use(
        { type: "reference", target: "part-model", id: "note" },
        {
          copies: Array.from({ length: count }, (_, i) => ({ key: `k${i}`, frame: frame(i * SPACING) })),
        },
      ),
    },
    joins: {},
  })));
}

function emptyRack(): IAutoMoviePartModel {
  return AutoMovieArchetypePart.model("rack", AutoMovieArchetypePart.use(AutoMovieArchetypePart.assemble({
    base: "floor",
    uses: {
      floor: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({})),
      unit: AutoMovieArchetypePart.use(
        { type: "reference", target: "part-model", id: "note" },
        { copies: [] },
      ),
    },
    joins: {},
  })));
}

function distinctRack(count: number): readonly IAutoMoviePartModel[] {
  const notes = Array.from({ length: count }, (_, i) =>
    AutoMovieArchetypePart.model(`note-${i}`, AutoMovieArchetypePart.use(AutoMovieArchetypeBanknote.part())),
  );
  const port = (x: number) => ({ frame: frame(x), accepts: "both" as const });
  const floorPorts = Object.fromEntries(notes.map((_, i) => [`mount${i}`, port(i * SPACING)]));
  const uses = Object.fromEntries(notes.map((note, i) => [
    `unit${i}`,
    AutoMovieArchetypePart.use({ type: "reference", target: "part-model", id: note.id }),
  ]));
  const joins = Object.fromEntries(notes.map((_, i) => [
    `unit${i}`,
    AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("floor", `mount${i}`),
      AutoMovieArchetypePart.ref(`unit${i}`, "base"),
    ),
  ]));
  const rack = AutoMovieArchetypePart.model("rack", AutoMovieArchetypePart.use(AutoMovieArchetypePart.assemble({
    base: "floor",
    uses: {
      floor: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(floorPorts)),
      ...uses,
    },
    joins,
  })));
  return [...notes, rack];
}

function open(events: string[]): AutoMovieCompiler {
  return new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute") events.push(name);
    },
  });
}

function tally(events: readonly string[], names: readonly string[]): Record<string, number> {
  return Object.fromEntries(names.map((name) => [name, events.filter((event) => event === name).length]));
}

function near(actual: number, expected: number, what: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 8 * Number.EPSILON * Math.max(1, Math.abs(expected)),
    `${what}: ${actual} != ${expected}`,
  );
}

/** Independently read one banknote's physical products in a fresh compiler. */
function baseline() {
  const events: string[] = [];
  using compiler = open(events);
  const note = AutoMovieArchetypePart.model("note", AutoMovieArchetypePart.use(AutoMovieArchetypeBanknote.part()));
  requireArchetypeFixture(compiler.parts.replace([note]));
  const scene = requireArchetypeFixture(compiler.parts.appearance("note"));
  const ref = { target: "part-model", id: "note" } as const;
  const extent = requireArchetypeFixture(compiler.model.product(ref, { type: "restExtent" }));
  const properties = requireArchetypeFixture(compiler.model.product(ref, { type: "properties" }));
  assert.ok(properties !== null);
  return { parts: scene.parts.length, extent, mass: properties.mass };
}

const BASE = baseline();

function expectedAt(base: typeof BASE, count: number) {
  const min = { x: base.extent.min.x, y: base.extent.min.y, z: base.extent.min.z };
  const max = {
    x: base.extent.max.x + (count - 1) * SPACING,
    y: base.extent.max.y,
    z: base.extent.max.z,
  };
  return {
    size: { x: max.x - min.x, y: max.y - min.y, z: max.z - min.z },
    mass: base.mass * count,
  };
}

function readRack(compiler: AutoMovieCompiler) {
  const ref = { target: "part-model", id: "rack" } as const;
  const scene = requireArchetypeFixture(compiler.parts.appearance("rack"));
  const extent = requireArchetypeFixture(compiler.model.product(ref, { type: "restExtent" }));
  const properties = requireArchetypeFixture(compiler.model.product(ref, { type: "properties" }));
  assert.ok(properties !== null);
  return { scene, extent, properties };
}

function checkOutput(
  result: ReturnType<typeof readRack>,
  count: number,
  label: string,
  keys: readonly { readonly key: string; readonly index: number }[],
): void {
  const expected = expectedAt(BASE, count);
  assert.equal(result.scene.parts.length, BASE.parts * count, `${label} occurrences`);
  const ids = result.scene.parts.map(({ id }) => id).join("\n");
  for (const { key } of keys) assert.ok(ids.includes(key), `${label} missing occurrence ${key}`);
  const xs = result.scene.parts
    .map((part) => part.transform?.translation.x ?? 0)
    .filter((x) => x !== 0 || count === 1);
  // Each copy key contributes at least one part; its translation follows the copy frame.
  for (const { key, index } of keys) {
    const matched = result.scene.parts.filter((part) => part.id.split(/[/:\[\]]/).includes(key));
    assert.ok(matched.length > 0, `${label} ${key}`);
    for (const part of matched) {
      const x = part.transform?.translation.x ?? 0;
      assert.ok(
        Math.abs(x - index * SPACING) <= 8 * Number.EPSILON * Math.max(1, index * SPACING) ||
          (index === 0 && x === 0),
        `${label} ${key} x=${x} expected ${index * SPACING}`,
      );
    }
  }
  assert.ok(xs.length > 0);
  near(result.extent.min.x, BASE.extent.min.x, `${label} min.x`);
  near(result.extent.max.x, BASE.extent.max.x + (count - 1) * SPACING, `${label} max.x`);
  near(result.extent.min.y, BASE.extent.min.y, `${label} min.y`);
  near(result.extent.max.y, BASE.extent.max.y, `${label} max.y`);
  near(result.extent.min.z, BASE.extent.min.z, `${label} min.z`);
  near(result.extent.max.z, BASE.extent.max.z, `${label} max.z`);
  near(result.extent.max.x - result.extent.min.x, expected.size.x, `${label} size.x`);
  near(result.properties.mass, expected.mass, `${label} mass`);
}

test("shared reference copies keep definition work bounded and occurrences linear at N and 2N", () => {
  const sharedWork: Record<number, { definition: Record<string, number>; placement: Record<string, number>; coldEvents: number }> = {};
  for (const count of [8, 16]) {
    const events: string[] = [];
    using compiler = open(events);
    const note = AutoMovieArchetypePart.model("note", AutoMovieArchetypePart.use(AutoMovieArchetypeBanknote.part()));
    requireArchetypeFixture(compiler.parts.replace([note, sharedRack(count)]));
    const first = readRack(compiler);
    const definition = tally(events, DEFINITION_EVENTS);
    const placement = tally(events, PLACEMENT_EVENTS);
    assert.ok((definition["partModel.compile"] ?? 0) <= 2, JSON.stringify(definition));
    sharedWork[count] = { definition, placement, coldEvents: events.length };
    assert.ok(events.length <= 40, `shared cold work bound: ${events.length}`);
    checkOutput(first, count, `shared ${count}`, Array.from({ length: count }, (_, i) => ({ key: `k${i}`, index: i })));

    events.length = 0;
    assert.deepEqual(requireArchetypeFixture(compiler.parts.appearance("rack")), first.scene);
    assert.deepEqual(events, [], "warm repeat does no work");

    // Positive control: one distinct definition per occurrence does linear definition work while
    // producing the same independent bounds and mass as the shared rack.
    const distinctEvents: string[] = [];
    using distinct = open(distinctEvents);
    requireArchetypeFixture(distinct.parts.replace(distinctRack(count)));
    const other = readRack(distinct);
    const distinctDefinition = tally(distinctEvents, DEFINITION_EVENTS);
    const distinctPlacement = tally(distinctEvents, PLACEMENT_EVENTS);
    assert.ok((distinctDefinition["partModel.compile"] ?? 0) > count, `distinct definitions compile for ${count}`);
    assert.ok((distinctDefinition["partModel.compile"] ?? 0) > (definition["partModel.compile"] ?? 0));
    assert.deepEqual(other.properties, first.properties);
    assert.deepEqual(other.extent, first.extent);
    checkOutput(other, count, `distinct ${count}`, Array.from({ length: count }, (_, i) => ({ key: `unit${i}`, index: i })));
    assert.deepEqual(distinctPlacement, sharedWork[count]!.placement, "distinct and shared expose the same public placement counters");
    assert.ok(distinctEvents.length > events.length, "distinct definitions do more cold work");
  }
  assert.deepEqual(sharedWork[8]!.definition, sharedWork[16]!.definition, "definition work is constant from N to 2N");
  assert.equal(sharedWork[8]!.coldEvents, sharedWork[16]!.coldEvents, "observed cold work is constant from N to 2N");
  assert.deepEqual(sharedWork[8]!.placement, sharedWork[16]!.placement, "no unobserved placement work is fabricated");
});

test("a course of repeated subject parts keeps definition work constant and counts every occurrence at N and 2N", () => {
  const counts: Record<number, { definition: Record<string, number>; placement: Record<string, number>; coldEvents: number }> = {};
  for (const count of [8, 16]) {
    const events: string[] = [];
    using compiler = open(events);
    const part: IAutoMoviePartAssembly = AutoMovieArchetypeCourse.part({
      member: AutoMovieArchetypeBanknote.part(),
      course: {
        shape: { type: "line", along: "x", align: "min" },
        count,
        spacing: SPACING,
      },
    });
    requireArchetypeFixture(compiler.parts.replace([
      AutoMovieArchetypePart.model("course", AutoMovieArchetypePart.use(part)),
    ]));
    const ref = { target: "part-model", id: "course" } as const;
    const scene = requireArchetypeFixture(compiler.parts.appearance("course"));
    const extent = requireArchetypeFixture(compiler.model.product(ref, { type: "restExtent" }));
    const properties = requireArchetypeFixture(compiler.model.product(ref, { type: "properties" }));
    assert.ok(properties !== null);
    const definition = tally(events, DEFINITION_EVENTS);
    const placement = tally(events, PLACEMENT_EVENTS);
    assert.ok((definition["partModel.compile"] ?? 0) <= 2, JSON.stringify(definition));
    counts[count] = { definition, placement, coldEvents: events.length };
    const expected = expectedAt(BASE, count);
    assert.equal(scene.parts.length, BASE.parts * count, `course ${count} occurrences`);
    near(extent.min.x, BASE.extent.min.x, `course ${count} min.x`);
    near(extent.max.x, BASE.extent.max.x + (count - 1) * SPACING, `course ${count} max.x`);
    near(extent.max.x - extent.min.x, expected.size.x, `course ${count} size.x`);
    near(properties.mass, expected.mass, `course ${count} mass`);
    events.length = 0;
    assert.deepEqual(requireArchetypeFixture(compiler.parts.appearance("course")), scene);
    assert.deepEqual(events, [], "warm repeat does no work");
  }
  assert.deepEqual(counts[8], counts[16], "course definition work is constant from N to 2N");
});

test("an empty occurrence list performs no placement work for the omitted copies", () => {
  const events: string[] = [];
  using compiler = open(events);
  const note = AutoMovieArchetypePart.model("note", AutoMovieArchetypePart.use(AutoMovieArchetypeBanknote.part()));
  requireArchetypeFixture(compiler.parts.replace([note, emptyRack()]));
  const scene = compiler.parts.appearance("rack");
  assert.equal(scene.success, false);
  assert.ok(scene.errors.some(({ kind, reason }) => kind === "missing" && reason.includes("No part")));
  const definition = tally(events, DEFINITION_EVENTS);
  assert.ok((definition["partModel.compile"] ?? 0) <= 1, "an unreferenced note is never compiled");
  const placement = tally(events, PLACEMENT_EVENTS);
  assert.equal(placement["partModel.assembleUse"] ?? 0, 0);
});
