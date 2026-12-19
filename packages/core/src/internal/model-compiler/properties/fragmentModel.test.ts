import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelFragment,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelContext } from "../IModelContext";
import type { IModelForm } from "../IModelForm";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { ModelFormCache } from "../ModelFormCache";
import { createModelContext } from "../createModelContext";
import { formModelShape } from "../formModelShape";
import { fragmentModel } from "./fragmentModel";

/** A vase with an L-shaped foot of several cells, a handle and a rim site. */
function declare(
  fragments: readonly IAutoMovieModelFragment[],
): IModelContext {
  const foot = {
    type: "extrusion",
    outer: [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 1 },
      { x: 1, y: 1 },
      { x: 1, y: 2 },
      { x: 0, y: 2 },
    ],
    depth: 1,
  } as const;
  const body = { type: "sphere", radius: 1 } as const;
  const context: IModelContext = createModelContext(
    {
      name: "vase",
      dimensions: {
        family: "vase",
        values: {},
        choices: {},
        bands: {},
        figures: {},
        units: {},
      },
      parts: [
        { id: "foot", shape: foot },
        { id: "body", shape: body },
        { id: "handle", shape: body },
      ],
      joints: [
        { id: "lift", kind: "slider", at: { part: null }, carries: ["handle"] },
      ],
      sites: [{ id: "rim", kind: "stack-top", at: { part: "body" } }],
      fragments,
      physics: null,
    } as Parameters<typeof createModelContext>[0],
    new ModelFormCache(),
  );
  for (const member of context.members.values()) {
    member.form = formModelShape(member.id === "foot" ? foot : body);
    member.frame = MODEL_ORIGIN;
  }
  return context;
}

/** The named entries found wrong. */
function refuse(fragments: readonly IAutoMovieModelFragment[]): string[] {
  const context: IModelContext = declare(fragments);
  fragmentModel(context);
  return context.errors.map(({ axis }): string => axis);
}

describe("fragmentModel", () => {
  it("takes every cell of a named part and the named sites", () => {
    const context: IModelContext = declare([
      { id: "base", parts: ["foot"] },
      { id: "top", parts: ["body"], sites: ["rim"] },
    ]);
    const [base, top]: IAutoMovieCompiledModel.IFragment[] =
      fragmentModel(context);
    assert.deepEqual(context.errors, []);
    assert.equal(
      base!.parts.length,
      context.members.get("foot")!.form!.solids.length,
    );
    assert.ok(base!.parts.length > 1);
    assert.ok(!("affordances" in base!));
    assert.deepEqual(top, { id: "top", parts: ["body"], affordances: ["rim"] });
  });

  it("sends each loose block of a wall off alone and leaves the rest", () => {
    const wall = {
      type: "masonry",
      width: 2,
      height: 0.8,
      depth: 0.2,
      block: { width: 0.4, height: 0.2 },
      loose: { x: 0, bottom: 0.2, width: 0.9, height: 0.4 },
    } as const;
    const context: IModelContext = declare([
      { id: "block", parts: ["foot"], each: "loose" },
    ]);
    const form: IModelForm = formModelShape(wall);
    context.members.get("foot")!.form = form;
    const fragments: IAutoMovieCompiledModel.IFragment[] =
      fragmentModel(context);
    assert.deepEqual(context.errors, []);
    // Courses 2 and 3 hold blocks whose middles lie within 0.45 m of the middle:
    // two at 0.2 m either side, and three at 0 and 0.4 m.
    assert.equal(fragments.length, 5);
    assert.ok(fragments.length < form.solids.length);
    for (const { id, parts } of fragments) {
      assert.equal(parts.length, 1);
      assert.equal(parts[0], id.replace("block", "foot"));
      const { position } = form.solids[Number(id.slice(6))]!.local;
      assert.ok(Math.abs(position.x) <= 0.45);
    }
  });

  it("refuses loose solids of a part without any, or with a site", () => {
    assert.deepEqual(
      refuse([
        { id: "a", parts: ["foot"], each: "loose" },
        { id: "b", parts: ["body"], each: "loose", sites: ["rim"] },
      ]),
      ["a", "b"],
    );
  });

  it("gives a part or a site to one fragment only", () => {
    assert.deepEqual(
      refuse([
        { id: "a", parts: ["foot"] },
        { id: "b", parts: ["foot-0"] },
      ]),
      ["b"],
    );
    assert.deepEqual(
      refuse([
        { id: "a", parts: ["foot"], sites: ["rim"] },
        { id: "b", parts: ["body"], sites: ["rim"] },
      ]),
      ["b"],
    );
  });

  it("refuses a joint among the named sites", () => {
    assert.deepEqual(
      refuse([{ id: "a", parts: ["handle"], sites: ["lift"] }]),
      ["a"],
    );
  });

  it("refuses an empty, repeated or unknown entry", () => {
    assert.deepEqual(
      refuse([
        { id: "empty", parts: [] },
        { id: "unknown", parts: ["lid"] },
        { id: "nowhere", parts: ["body"], sites: ["spout"] },
        { id: "twice", parts: ["foot"] },
        { id: "twice", parts: ["handle"] },
      ]),
      ["empty", "unknown", "nowhere", "twice"],
    );
  });
});
