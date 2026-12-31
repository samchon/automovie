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
          copies: Array.from({ length: count }, (_, i) => ({ key: `k${i}`, frame: frame(i * 0.2) })),
        },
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
  const floorPorts = Object.fromEntries(notes.map((_, i) => [`mount${i}`, port(i * 0.2)]));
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

test("shared reference copies keep definition work bounded and occurrences linear at N and 2N", () => {
  const counts: Record<number, Record<string, number>> = {};
  for (const count of [8, 16]) {
    const events: string[] = [];
    using compiler = open(events);
    const note = AutoMovieArchetypePart.model("note", AutoMovieArchetypePart.use(AutoMovieArchetypeBanknote.part()));
    requireArchetypeFixture(compiler.parts.replace([note, sharedRack(count)]));
    const baseParts = requireArchetypeFixture(compiler.parts.appearance("note")).parts.length;
    events.length = 0;
    const scene = requireArchetypeFixture(compiler.parts.appearance("rack"));
    assert.equal(scene.parts.length, baseParts * count);
    const definition = Object.fromEntries(DEFINITION_EVENTS.map((name) => [
      name,
      events.filter((event) => event === name).length,
    ]));
    assert.ok((definition["partModel.compile"] ?? 0) <= 2, JSON.stringify(definition));
    counts[count] = definition;

    events.length = 0;
    assert.deepEqual(requireArchetypeFixture(compiler.parts.appearance("rack")), scene);
    assert.deepEqual(events, [], "warm repeat does no work");

    const ref = { target: "part-model", id: "rack" } as const;
    const properties = requireArchetypeFixture(compiler.model.product(ref, { type: "properties" }));
    assert.ok(properties !== null);
    const extent = requireArchetypeFixture(compiler.model.product(ref, { type: "restExtent" }));
    const massBefore = properties.mass;
    assert.ok(massBefore > 0);
    assert.ok(Math.abs((extent.max.x - extent.min.x) - ((count - 1) * 0.2 + 0.156)) < 1e-9);

    // Positive control: one distinct model per occurrence does linear definition work while
    // producing the same mass and bounds as the shared rack.
    const distinctEvents: string[] = [];
    using distinct = open(distinctEvents);
    requireArchetypeFixture(distinct.parts.replace(distinctRack(count)));
    requireArchetypeFixture(distinct.parts.appearance("rack"));
    const compiled = distinctEvents.filter((event) => event === "partModel.compile").length;
    assert.ok(compiled > count, `distinct definitions compile ${compiled} for ${count}`);
    assert.ok(compiled > (definition["partModel.compile"] ?? 0));
    assert.deepEqual(
      requireArchetypeFixture(distinct.model.product(ref, { type: "properties" })),
      properties,
    );
    assert.deepEqual(
      requireArchetypeFixture(distinct.model.product(ref, { type: "restExtent" })),
      extent,
    );
  }
  assert.deepEqual(counts[8], counts[16], "definition work is constant from N to 2N");
});

test("a course of repeated subject parts keeps definition work constant at N and 2N", () => {
  const counts: Record<number, Record<string, number>> = {};
  for (const count of [8, 16]) {
    const events: string[] = [];
    using compiler = open(events);
    const part: IAutoMoviePartAssembly = AutoMovieArchetypeCourse.part({
      member: AutoMovieArchetypeBanknote.part(),
      course: {
        shape: { type: "line", along: "x", align: "min" },
        count,
        spacing: 0.2,
      },
    });
    requireArchetypeFixture(compiler.parts.replace([
      AutoMovieArchetypePart.model("course", AutoMovieArchetypePart.use(part)),
    ]));
    events.length = 0;
    const first = requireArchetypeFixture(compiler.parts.appearance("course"));
    const definition = Object.fromEntries(DEFINITION_EVENTS.map((name) => [
      name,
      events.filter((event) => event === name).length,
    ]));
    assert.ok((definition["partModel.compile"] ?? 0) <= 2, JSON.stringify(definition));
    counts[count] = definition;
    events.length = 0;
    assert.deepEqual(requireArchetypeFixture(compiler.parts.appearance("course")), first);
    assert.deepEqual(events, [], "warm repeat does no work");
  }
  assert.deepEqual(counts[8], counts[16], "course definition work is constant from N to 2N");
});
