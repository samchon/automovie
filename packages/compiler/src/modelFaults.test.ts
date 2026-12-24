import type { IAutoMovieEnvironmentDeclaration, IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "./index";
import { box } from "./internal/test/box";

const location = { file: "faults.ts", line: 1, column: 1 } as const;
const identity = { x: 0, y: 0, z: 0, w: 1 };

/** A box of 1 by 2 by 3 m beside a part whose model nobody declared. */
const broken: IAutoMovieModelDeclaration = {
  ...box(), id: "broken",
  parts: [
    { id: "shape", shape: { type: "box", width: 1, height: 2, depth: 3 } },
    { id: "lost", shape: { type: "assembly", model: { type: "reference", target: "model", id: "nobody", location } } },
  ],
};

test("a model with a part that nobody declared is handed out without that part, beside its errors", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.add(broken).success);
    const compiled = compiler.model.compile("broken");
    assert.ok(!compiled.success && compiled.value !== null);
    assert.ok(compiled.errors.length > 0);
    assert.deepEqual(compiled.value.model.parts.map(({ id }) => id), ["shape"]);
    // The compilation has told the errors, so a product of its answer has none.
    const extent = compiler.model.product(compiled.value, { type: "restExtent" });
    assert.ok(extent.success);
    assert.deepEqual([0, 1, 2].map((i) => {
      const axis = (["x", "y", "z"] as const)[i]!;
      return extent.value.max[axis] - extent.value.min[axis];
    }), [1, 2, 3]);
    // Asked by its name, each product repeats them beside its value.
    const named = compiler.model.product("broken", { type: "restExtent" });
    assert.ok(!named.success);
    assert.deepEqual(named.value, extent.value);
    assert.deepEqual(named.errors.map(({ segments, reason }) => [segments, reason]),
      compiled.errors.map(({ segments, reason }) => [segments, reason]));
    const reader = compiler.model.prepare(compiled.value, { tables: ["solids"], sites: [] });
    assert.ok(reader.success);
    // Of a model that nobody declared there is nothing to hand out.
    const missing = compiler.model.compile("nobody");
    assert.ok(!missing.success);
    assert.equal(missing.value, null);
  } finally {
    compiler.close();
  }
});

test("a faulty model is placed, and its errors reach the environment once", (): void => {
  const compiler = new AutoMovieCompiler();
  const stage: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "stage", location,
    entries: [{ type: "place", id: "crate", location, place: { offset: { x: 5, y: 0, z: 0 } },
      content: { type: "object", model: { type: "reference", target: "model", id: "broken", location } } }],
  };
  try {
    assert.ok(compiler.add(broken).success);
    assert.ok(compiler.add(stage).success);
    const { errors } = compiler.model.compile("broken") as { errors: readonly unknown[] };
    const compiled = compiler.environment.compile("stage");
    assert.ok(!compiled.success && compiled.value !== null);
    assert.equal(compiled.errors.length, errors.length);
    assert.ok(compiled.errors.every(({ kind }) => kind === "dependency"));
    const [crate, ...others] = compiled.value.placements;
    assert.deepEqual(others, []);
    assert.equal(crate!.bounds!.max.x - crate!.bounds!.min.x, 1);
    const drawn = compiler.environment.display(compiled.value);
    assert.ok(drawn.success);
    assert.deepEqual(drawn.value.map(({ model }) => model.parts.map(({ id }) => id)), [["shape"]]);
    // Asked by its name, a question repeats what is wrong with the environment.
    const named = compiler.environment.display("stage");
    assert.ok(!named.success);
    assert.deepEqual(named.value, drawn.value);
    assert.equal(named.errors.length, errors.length);
  } finally {
    compiler.close();
  }
});

test("a model whose carrier nobody declared stands in its own frame", (): void => {
  const compiler = new AutoMovieCompiler();
  const mounted: IAutoMovieModelDeclaration = { ...box(), attachment: {
    wearer: { type: "reference", target: "model", id: "nobody", location }, target: "joint", id: "top",
    frame: { translation: { x: 0, y: 7, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
  } };
  try {
    const alone = compiler.model.product(box(), { type: "restExtent" });
    assert.ok(alone.success);
    const carried = compiler.model.product(mounted, { type: "restExtent" });
    assert.ok(!carried.success);
    assert.ok(carried.errors.length > 0);
    // What is told is the carrier, not the model's own attachment.
    assert.ok(carried.errors.every(({ reason }) => !reason.includes("placement")));
    assert.deepEqual(carried.value, alone.value);
  } finally {
    compiler.close();
  }
});

test("a model takes its sizes from the named dimensions of the model that carries it", (): void => {
  const compiler = new AutoMovieCompiler();
  const stand: IAutoMovieModelDeclaration = {
    ...box(), id: "stand", draw: { family: "stand", units: { girth: "m", lean: "degrees" }, fixed: { girth: 0.9, lean: 5 } },
    parts: [{ id: "trunk", shape: { type: "box", width: { dimension: "girth" }, height: 2, depth: 3 } }],
    sites: [{ id: "waist", at: { part: "trunk" }, surface: { type: "point" } }],
  };
  const cover = (measure: string): IAutoMovieModelDeclaration => ({
    ...box(), id: "cover", draw: { family: "cover", units: { width: "m" }, wearer: { width: measure } },
    parts: [{ id: "shape", shape: { type: "box", width: { dimension: "width" }, height: 2, depth: 3 } }],
    attachment: { wearer: { type: "reference", target: "model", id: "stand", location }, target: "site", id: "waist",
      frame: { translation: { x: 0, y: 0, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } } },
  });
  try {
    assert.ok(compiler.add(stand).success);
    const worn = compiler.model.compile(cover("girth"));
    assert.ok(worn.success, JSON.stringify(worn));
    assert.equal(worn.value.model.dimensions.width, 0.9);
    // A measure that the carrier lacks, or has in another unit, is told once.
    for (const [measure, reason] of [["chest", /no measure chest/], ["lean", /in degrees, not in m/]] as const) {
      const bare = compiler.model.compile(cover(measure));
      assert.ok(!bare.success);
      assert.equal(bare.errors.filter((error) => reason.test(error.reason)).length, 1);
    }
  } finally {
    compiler.close();
  }
});

test("a product that a model does not have names the ones on offer", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.add(box()).success);
    const asked = compiler.model.product("box" as never, { type: "rig" });
    assert.ok(!asked.success);
    assert.equal(asked.value, null);
    assert.match(asked.errors[0]!.reason, /no product rig/);
    assert.match(asked.errors[0]!.fix, /restExtent/);
  } finally {
    compiler.close();
  }
});

test("a declaration without a drawing says what can be asked of it, whatever is asked", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    const drawn = compiler.model.compile({ target: "garment", id: "coat" } as unknown as string);
    assert.ok(!drawn.success);
    assert.equal(drawn.value, null);
    assert.deepEqual(drawn.errors.map(({ kind, reason, fix }) => [kind, reason, fix]),
      [["unsupported", "A garment has no drawing of its own.", "Ask it for cut."]]);
  } finally {
    compiler.close();
  }
});
