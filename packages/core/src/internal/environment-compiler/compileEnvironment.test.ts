import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { nclose, qclose, vclose } from "@automovie/config";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentMass,
  IAutoMovieEnvironmentObject,
  IAutoMovieError,
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { AutoMovieCoreEnvironmentCompiler } from "../../environment/AutoMovieCoreEnvironmentCompiler";
import { buildEnvironmentSolid } from "./buildEnvironmentSolid";
import { compileEnvironment } from "./compileEnvironment";
import { createEnvironmentMemory } from "./createEnvironmentMemory";
import { layEnvironmentPlate } from "./layEnvironmentPlate";
import { triangulateRegion } from "../planar-region/triangulateRegion";

describe("compileEnvironment", (): void => {
  it("places an entry as on * offset * turn * inverse(by)", (): void => {
    // The base turns +X into -Z. Its "top" lies at (1, 2, 0), so at (0, 2, -1).
    const place = compile([
      {
        id: "cup",
        content: object({ handle: { x: 0, y: 0, z: 0.5 } }),
        place: { on: "base/top", offset: { x: 0, y: 0.25, z: 0 }, by: "handle" },
      },
      {
        id: "base",
        content: object({ top: { x: 1, y: 2, z: 0 } }),
        place: { offset: { x: 10, y: 0, z: 0 }, turn: QUARTER },
      },
    ]);
    const top = place.anchors["base/top"]!;
    assert.ok(vclose(top.translation, { x: 10, y: 2, z: -1 }));
    assert.ok(qclose(top.rotation, QUARTER));
    const handle = place.anchors["cup/handle"]!.translation;
    assert.ok(vclose(handle, { x: 10, y: 2.25, z: -1 }));
    // The cup's +Z now points along +X, so its origin lies half a metre back.
    assert.ok(
      vclose(place.anchors.cup!.translation, { x: 9.5, y: 2.25, z: -1 }),
    );
    assert.deepEqual(
      place.stage.set.map(({ node }): string => node),
      ["yard/cup", "yard/base"],
    );
  });

  it("stands every entry in the environment's own frame", (): void => {
    const place = compile([{ id: "block", content: mass(2) }], {
      frame: { position: { x: 0, y: 5, z: 0 }, rotation: QUARTER },
    });
    assert.ok(vclose(place.stage.set[0]!.position, { x: 0, y: 5, z: 0 }));
    assert.ok(qclose(place.anchors.block!.rotation, QUARTER));
  });

  it("publishes one model for equal contents", (): void => {
    const place = compile([
      { id: "one", content: object({}) },
      { id: "house", content: mass(3), place: { offset: { x: 18, y: 0, z: 0 } } },
      { id: "two", content: object({}), place: { offset: { x: 9, y: 0, z: 0 } } },
    ]);
    // In the order of the entries, whatever each one is.
    assert.deepEqual(
      place.stage.set.map(({ model }): string => model),
      ["yard/one", "yard/house/facade", "yard/one"],
    );
    assert.equal(place.runtime.models.length, 2);
  });

  it("compiles equal declared models once and shares their model record", (): void => {
    const declared = (id: string): IAutoMovieEnvironmentObject => ({
      type: "object",
      model: {
        type: "declared",
        declaration: {
          ...BOX,
          id,
        },
      },
    });
    const place = compile([
      { id: "one", content: declared("first") },
      {
        id: "two",
        content: declared("second"),
        place: { offset: { x: 3, y: 0, z: 0 } },
      },
    ]);
    assert.equal(place.runtime.models.length, 1);
    assert.deepEqual(
      place.stage.set.map(({ node, model }): string[] => [node, model]),
      [
        ["yard/one", "yard/one"],
        ["yard/two", "yard/one"],
      ],
    );
    assert.ok(
      vclose(place.stage.set[1]!.position, { x: 3, y: 0, z: 0 }),
    );
  });

  it("reuses unchanged model forms across environment edits", (): void => {
    const memory = createEnvironmentMemory();
    const object = (width: number): IAutoMovieEnvironmentObject => ({
      type: "object",
      model: {
        type: "declared",
        declaration: {
          ...BOX,
          name: "pair",
          dimensions: {
            ...BOX.dimensions,
            family: "pair",
            values: { width },
          },
          parts: [
            {
              id: "fixed",
              shape: { type: "box", width: 0.23, height: 0.31, depth: 0.43 },
            },
            {
              id: "edited",
              shape: { type: "box", width, height: 0.31, depth: 0.43 },
            },
          ],
        },
      },
    });
    const edit = (width: number): void => {
      const result = compileEnvironment(
        { id: "yard", entries: [{ id: "one", content: object(width) }] },
        memory,
      );
      assert.ok(result.success);
    };
    edit(0.37);
    assert.equal(memory.forms.size, 2);
    edit(0.41);
    assert.equal(memory.forms.size, 3);
  });

  it("puts a stated frame in the place of the model's own", (): void => {
    const place = compile([
      {
        id: "cup",
        content: {
          ...object(TOP),
          model: {
            type: "compiled",
            model: {
              ...MODEL,
              affordances: [
                {
                  id: "top",
                  kind: "surface",
                  frame: {
                    translation: { x: 0, y: 9, z: 0 },
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                    scale: { x: 1, y: 1, z: 1 },
                  },
                  extent: null,
                },
              ],
            },
          },
        },
      },
    ]);
    assert.ok(
      vclose(place.anchors["cup/top"]!.translation, { x: 0, y: 1, z: 0 }),
    );
  });

  it("prefixes every name with an id that is a path", (): void => {
    const place = compile([{ id: "cup", content: object({}) }], {
      id: "town/yard",
    });
    assert.equal(place.stage.set[0]!.node, "town/yard/cup");
  });

  it("gives every prop its own model", (): void => {
    const chair: IAutoMovieEnvironmentObject = {
      ...object({}),
      prop: { articulation: null },
    };
    const place = compile([
      { id: "one", content: chair },
      { id: "two", content: chair, place: { offset: { x: 9, y: 0, z: 0 } } },
    ]);
    assert.deepEqual(
      place.runtime.props.map(({ node, model }): string[] => [node, model.id]),
      [
        ["yard/one", "yard/one"],
        ["yard/two", "yard/two"],
      ],
    );
  });

  it("builds a mass over its whole outline from the origin to its height", (): void => {
    const place = compile([{ id: "block", content: mass(3) }]);
    assert.equal(place.stage.set[0]!.node, "yard/block/facade");
    assert.equal(place.builtEnvironments[0]!.id, "yard/block");
    const { geometry, transform } = place.runtime.models[0]!.parts[0]!;
    assert.equal(geometry.type, "mesh");
    if (geometry.type !== "mesh") return;
    const { positions } = geometry.mesh;
    // The quarter turn about +X takes (x, y, z) to (x, -z, y).
    const heights: number[] = [];
    const depths: number[] = [];
    for (let at: number = 0; at < positions.length; at += 3) {
      depths.push(positions[at + 1]!);
      heights.push(transform!.translation.y - positions[at + 2]!);
    }
    assert.ok(nclose(Math.min(...heights), 0));
    assert.ok(nclose(Math.max(...heights), 3));
    assert.ok(nclose(Math.min(...depths), 1));
    assert.ok(nclose(Math.max(...depths), 5));
  });

  it("refuses an unknown reference with the names there are", (): void => {
    const errors = refuse([
      { id: "base", content: object({ top: { x: 0, y: 1, z: 0 } }) },
      { id: "cup", content: object({}), place: { on: "base/side" } },
      { id: "lid", content: object({}), place: { on: "pot" } },
      { id: "spoon", content: object({}), place: { on: "cup" } },
    ]);
    assert.deepEqual(
      errors.map(({ path, value }): unknown => [path, value]),
      [
        ["entries.cup.place.on", "base/side"],
        ["entries.lid.place.on", "pot"],
      ],
    );
    assert.deepEqual("feasible" in errors[0]! && errors[0].feasible, {
      kind: "alternatives",
      values: ["base", "base/top"],
    });
  });

  it("names the entries that wait for each other", (): void => {
    const errors = refuse([
      { id: "a", content: object({}), place: { on: "b" } },
      { id: "b", content: object({}), place: { on: "c" } },
      { id: "c", content: object({}), place: { on: "a" } },
      { id: "d", content: object({}) },
    ]);
    assert.equal(errors.length, 1);
    assert.deepEqual(errors[0]!.value, [
      "anchor:a",
      "anchor:b",
      "anchor:c",
      "anchor:a",
    ]);
  });

  it("refuses a place beside a content that places itself", (): void => {
    const errors = refuse([
      {
        id: "chairs",
        content: { type: "furnishing", room: { type: "room", room: "house/hall" } },
        place: { offset: { x: 1, y: 0, z: 0 } },
      },
    ]);
    const found = errors.find(({ path }): boolean => path === "entries.chairs.place.on");
    assert.match(found!.reason, /already states where it stands/);
  });

  it("collects the findings of every entry", (): void => {
    const errors = refuse([
      { id: "a", content: mass(-1) },
      { id: "a", content: mass(1) },
      { id: "b/c", content: mass(1) },
      { id: "d", content: object({}), place: { by: "grip" } },
      { id: "e", content: object({}), place: { on: "a" } },
    ]);
    assert.deepEqual(
      errors.map(({ path }): string => path),
      [
        "entries.a",
        "entries.b/c",
        "entries.a.content.height",
        "entries.d.place.by",
      ],
    );
  });

  it("re-places entries after an environment frame edit while sharing their drafts", (): void => {
    const memory = createEnvironmentMemory();
    const declaration = (
      rotation: typeof QUARTER,
    ): IAutoMovieEnvironmentDeclaration => ({
      id: "yard",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation },
      entries: [
        { id: "one", content: mass(2), place: { offset: { x: 1, y: 0, z: 0 } } },
        { id: "two", content: mass(2), place: { offset: { x: 4, y: 0, z: 0 } } },
      ],
    });
    const first = compileEnvironment(
      declaration({ x: 0, y: 0, z: 0, w: 1 }),
      memory,
    );
    assert.ok(first.success);
    assert.equal(memory.drafts.size, 1);
    assert.ok(vclose(first.value.anchors.one!.translation, { x: 1, y: 0, z: 0 }));
    const second = compileEnvironment(declaration(QUARTER), memory);
    assert.ok(second.success);
    assert.equal(memory.drafts.size, 1);
    assert.ok(vclose(second.value.anchors.one!.translation, { x: 0, y: 0, z: -1 }));
    assert.ok(vclose(second.value.anchors.two!.translation, { x: 0, y: 0, z: -4 }));
    assert.deepEqual(
      second.value.stage.set.map(({ model }) => model),
      ["yard/one/facade", "yard/two/facade"],
    );
  });

  it("drafts equal contents once whatever order they state their keys in", (): void => {
    const memory = createEnvironmentMemory();
    const result = compileEnvironment(
      {
        id: "yard",
        entries: [
          {
            id: "one",
            content: {
              type: "mass",
              outline: { type: "rectangle", x: 0, z: 0, width: 2, depth: 2 },
              height: 2,
              finish: { color: "#808080" },
            },
          },
          {
            id: "two",
            content: {
              finish: { color: "#808080" },
              height: 2,
              outline: { depth: 2, width: 2, z: 0, x: 0, type: "rectangle" },
              type: "mass",
            },
            place: { offset: { x: 4, y: 0, z: 0 } },
          },
        ],
      },
      memory,
    );
    assert.ok(result.success);
    assert.equal(memory.drafts.size, 1);
  });

  it("computes and prepares the public compiler with the same result", (): void => {
    const prepared = AutoMovieCoreEnvironmentCompiler.prepare();
    const declaration = (x: number): IAutoMovieEnvironmentDeclaration => ({
      id: "yard",
      entries: [
        { id: "block", content: mass(2), place: { offset: { x, y: 0, z: 0 } } },
        { id: "cup", content: object(TOP), place: { on: "block" } },
      ],
    });
    const first = prepared(declaration(1));
    const direct = AutoMovieCoreEnvironmentCompiler.compile(declaration(1));
    assert.ok(first.success && direct.success);
    assert.deepEqual(first.value, direct.value);
    const moved = prepared(declaration(4));
    assert.ok(moved.success);
    assert.ok(
      vclose(moved.value.anchors["cup/top"]!.translation, { x: 4, y: 1, z: 0 }),
    );
  });

  it("computes after an edit only what the edit reaches", (): void => {
    const prepared = AutoMovieCoreEnvironmentCompiler.prepare();
    const entries = (x: number, height: number): IAutoMovieEnvironmentEntry[] => [
      { id: "base", content: object(TOP), place: { offset: { x, y: 0, z: 0 } } },
      { id: "cup", content: object({}), place: { on: "base/top" } },
      { id: "block", content: mass(height) },
    ];
    const run = (x: number, height: number): IAutoMovieCompiledEnvironment => {
      const result = prepared({ id: "yard", entries: entries(x, height) });
      assert.ok(result.success);
      return result.value;
    };
    const first = run(1, 2);
    const moved = run(4, 2);
    assert.equal(moved.anchors.block, first.anchors.block);
    assert.ok(vclose(moved.anchors.cup!.translation, { x: 4, y: 1, z: 0 }));
    const grown = run(4, 3);
    assert.equal(grown.anchors.cup, moved.anchors.cup);
    assert.equal(
      grown.runtime.models[0]!.parts,
      first.runtime.models[0]!.parts,
    );
    assert.deepEqual(grown, compile(entries(4, 3)));
  });

  it("recomputes a replaced model and keeps the one it was given", (): void => {
    const prepared = AutoMovieCoreEnvironmentCompiler.prepare();
    const declaration = (model: IAutoMovieModel): IAutoMovieEnvironmentDeclaration => ({
      id: "yard",
      entries: [
        { id: "base", content: { ...object(TOP), model: { type: "compiled", model } } },
        { id: "cup", content: object({}), place: { on: "base/top" } },
      ],
    });
    const run = (model: IAutoMovieModel): IAutoMovieCompiledEnvironment => {
      const result = prepared(declaration(model));
      assert.ok(result.success);
      return result.value;
    };
    const first = run(MODEL);
    const kept = run(MODEL);
    assert.equal(kept.runtime.models[0]!.parts, first.runtime.models[0]!.parts);
    assert.equal(kept.anchors.cup, first.anchors.cup);
    const taller: IAutoMovieModel = block(2);
    const replaced = run(taller);
    assert.notEqual(
      replaced.runtime.models[0]!.parts,
      first.runtime.models[0]!.parts,
    );
    const direct = AutoMovieCoreEnvironmentCompiler.compile(declaration(taller));
    assert.ok(direct.success);
    assert.deepEqual(replaced, direct.value);
  });

  it("states no dependency by the order of its entries", (): void => {
    const base: IAutoMovieEnvironmentEntry = {
      id: "base",
      content: object(TOP),
      place: { offset: { x: 2, y: 0, z: 0 } },
    };
    const cup: IAutoMovieEnvironmentEntry = {
      id: "cup",
      content: object({}),
      place: { on: "base/top" },
    };
    const after = compile([base, cup]);
    const before = compile([cup, base]);
    assert.ok(vclose(before.anchors.cup!.translation, { x: 2, y: 1, z: 0 }));
    assert.deepEqual(before.anchors, after.anchors);
    assert.deepEqual(
      before.stage.set.map(({ node }): string => node),
      ["yard/cup", "yard/base"],
    );
  });
});

const QUARTER = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

const TOP = { top: { x: 0, y: 1, z: 0 } };

/** One model object, so that contents that hold it are equal. */
const MODEL: IAutoMovieModel = block();

/** A model declaration whose only declared difference can be its id. */
const BOX: IAutoMovieModelDeclaration = {
  name: "box",
  dimensions: {
    family: "box",
    values: {},
    choices: {},
    bands: {},
    figures: {},
    units: {},
  },
  parts: [{ id: "body", shape: { type: "box", width: 1, height: 1, depth: 1 } }],
  physics: { material: "wood", mass: 1 },
};

function block(height: number = 1): IAutoMovieModel {
  const region = triangulateRegion(
    [
      { x: -0.5, y: -0.5 },
      { x: 0.5, y: -0.5 },
      { x: 0.5, y: 0.5 },
      { x: -0.5, y: 0.5 },
    ],
    [],
    "block",
  );
  assert.ok(region.success);
  return buildEnvironmentSolid("block", "block", { color: "#808080" }, [
    layEnvironmentPlate("solid", region.value, 0, height),
  ]);
}

function object(
  anchors: Record<string, { x: number; y: number; z: number }>,
): IAutoMovieEnvironmentObject {
  return {
    type: "object",
    model: { type: "compiled", model: MODEL },
    anchors: Object.fromEntries(
      Object.entries(anchors).map(([name, position]) => [
        name,
        { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      ]),
    ),
  };
}

function mass(height: number): IAutoMovieEnvironmentMass {
  return {
    type: "mass",
    outline: { type: "rectangle", x: 0, z: 1, width: 6, depth: 4 },
    height,
    finish: { color: "#808080" },
  };
}

function compile(
  entries: IAutoMovieEnvironmentEntry[],
  rest: Partial<IAutoMovieEnvironmentDeclaration> = {},
): IAutoMovieCompiledEnvironment {
  const result = AutoMovieCoreEnvironmentCompiler.compile({
    id: "yard",
    entries,
    ...rest,
  });
  if (!result.success)
    assert.fail(result.errors.map(({ reason }): string => reason).join("\n"));
  return result.value;
}

function refuse(
  entries: IAutoMovieEnvironmentEntry[],
): readonly IAutoMovieError[] {
  const result = AutoMovieCoreEnvironmentCompiler.compile({
    id: "yard",
    entries,
  });
  assert.ok(!result.success);
  return result.errors;
}
