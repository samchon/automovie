import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelFragment,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelContext } from "../IModelContext";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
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
    new Map(),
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
