import type { IAutoMovieModelRelation, IAutoMovieModelShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelForm } from "../model-form/IModelForm";
import { modelForms } from "../model-form/modelForms";
import type { IModelInput } from "../model-runtime/IModelInput";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { assembleModel } from "../model-runtime/assembleModel";
import { digestTestContent } from "../test/model/digestTestContent";
import { checkModelRelations } from "./checkModelRelations";

type Finding = ModelIssues["errors"][number];
type Layout = Pick<IModelInput, "parts" | "connections"> & Partial<Pick<IModelInput, "joints" | "repeats">>;

const box = (id: string, width: number, height: number, depth: number): IModelInput["parts"][number] =>
  ({ id, shape: { type: "box", width, height, depth } });

/** Build a model of wooden boxes and return what the relations find in it. */
function findings(layout: Layout, relations: readonly IAutoMovieModelRelation[]): readonly Finding[] {
  const input: IModelInput = {
    id: "rig", family: "box", name: "rig", stands: false, dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    sites: [], joints: [], materials: [], images: [], fragments: [], lines: [],
    physics: { mass: 3, material: "wood" }, ...layout,
  };
  const issues: ModelIssues = new ModelIssues();
  checkModelRelations(assembleModel(input, (shape: IAutoMovieModelShape, physical: boolean): readonly IModelForm[] => {
    const result: ReturnType<typeof modelForms> = modelForms({ shape, physical });
    assert.ok(result.success);
    return result.value;
  }, digestTestContent), relations, input.repeats ?? [], issues);
  return issues.errors;
}

/** Read the one finding and compare the missing metres in its value. */
function refused(found: readonly Finding[], missing: number, ...names: readonly string[]): void {
  assert.equal(found.length, 1);
  assert.ok(Math.abs(Number(found[0]!.value) - missing) < 1e-9, `${found[0]!.value}`);
  for (const name of names) assert.ok(found[0]!.reason.includes(name), found[0]!.reason);
}

/** A post of 50 mm on a tilted plate of 400 by 300 mm, moved along the plate and off its face. */
const post = (x: number, y: number): Layout => ({
  parts: [box("plate", 0.4, 0.02, 0.3), box("post", 0.05, 0.5, 0.05)],
  connections: [
    { parent: { part: null, turn: { x: 17, z: 31 }, offset: { y: 0.6 } }, child: { part: "plate" } },
    { parent: { part: "plate", align: { y: "max" }, offset: { x, y } }, child: { part: "post", align: { y: "min" } } },
  ],
});

/** A leaf of 300 mm that a hinge swings toward a wall whose face stands at 340 mm. */
const door = (travel: number): Layout => ({
  parts: [box("leaf", 0.3, 1, 0.02), box("wall", 0.4, 1, 0.02)],
  connections: [
    { parent: { part: null }, child: { part: "leaf", align: { x: "min" } } },
    { parent: { part: null, offset: { z: -0.35 } }, child: { part: "wall" } },
  ],
  joints: [{ id: "hinge", kind: "hinge", at: { part: null }, carries: ["leaf"], travel }],
});

/** Five keys of 20 mm in a row on a board of 200 mm. */
const keys = (spacing: number): Layout => ({
  parts: [box("key", 0.02, 0.01, 0.02), box("board", 0.2, 0.01, 0.05)],
  repeats: [{ parts: ["key"], course: { type: "line", along: "x", align: "center" }, spacing, count: 5 }],
  connections: [
    { parent: { part: null }, child: { part: "key", align: { y: "min" } } },
    { parent: { part: null }, child: { part: "board", align: { y: "max" } } },
  ],
});

/** A bolt of 100 mm along a leaf one metre wide. */
const bolt = (x: number): Layout => ({
  parts: [box("leaf", 1, 2, 0.05), { id: "bolt", shape: { type: "cylinder", radius: 0.01, height: 0.1 } }],
  connections: [
    { parent: { part: null }, child: { part: "leaf" } },
    { parent: { part: "leaf", offset: { x }, turn: { z: 90 } }, child: { part: "bolt" } },
  ],
});

describe("checkModelRelations", () => {
  it("holds a thing that rests on a tilted face with the margin asked for", () => {
    // The post ends at 0.125 m and the plate at 0.2 m.
    assert.deepEqual(findings(post(0.1, 0), [{ type: "on", things: ["post"], of: "plate", margin: 0.075 }]), []);
  });

  it("refuses a thing on a face with the margin, the overhang or the gap that is wrong", () => {
    refused(findings(post(0.1, 0), [{ type: "on", things: ["post"], of: "plate", margin: 0.08 }]), 0.005, "post", "plate");
    refused(findings(post(0.19, 0), [{ type: "on", things: ["post"], of: "plate" }]), 0.015, "over the edge");
    refused(findings(post(0.1, 0.003), [{ type: "on", things: ["post"], of: "plate" }]), 0.003, "stands 0.003 m off");
  });

  it("compares two things at the end of the joint between them", () => {
    // At 90 degrees the leaf's end stands at 300 mm, 40 mm before the wall.
    const apart = (distance: number): readonly IAutoMovieModelRelation[] => [{ type: "apart", things: ["leaf"], from: ["wall"], distance }];
    assert.deepEqual(findings(door(90), apart(0.04)), []);
    refused(findings(door(90), apart(0.05)), 0.01, "leaf", "wall", "hinge at 90");
    assert.deepEqual(findings(door(45), apart(0.05)), []);
  });

  it("keeps the copies of a repeated part apart and on their carrier", () => {
    const apart: IAutoMovieModelRelation = { type: "apart", things: ["key"], from: ["key"], distance: 0.002 };
    const on: IAutoMovieModelRelation = { type: "on", things: ["key"], of: "board", margin: 0.005 };
    assert.deepEqual(findings(keys(0.022), [apart, on]), []);
    const close: readonly Finding[] = findings(keys(0.021), [apart, on]);
    assert.equal(close.length, 4);
    for (const { value } of close) assert.ok(Math.abs(Number(value) - 0.001) < 1e-9, `${value}`);
    // The outer keys end at 110 mm and the board at 100 mm.
    const wide: readonly Finding[] = findings(keys(0.05), [apart, on]);
    assert.equal(wide.length, 2);
    for (const { value } of wide) assert.ok(Math.abs(Number(value) - 0.015) < 1e-9, `${value}`);
  });

  it("holds a thing inside its part and refuses it by what reaches out", () => {
    // The bolt ends 50 mm beyond its middle, the leaf at 500 mm.
    const inside = (margin: number): readonly IAutoMovieModelRelation[] => [{ type: "inside", things: ["bolt"], of: "leaf", margin }];
    assert.deepEqual(findings(bolt(0.44), inside(0.01)), []);
    refused(findings(bolt(0.47), inside(0)), 0.02, "bolt", "leaf");
    refused(findings(bolt(0.44), inside(0.0125)), 0.0025, "bolt", "leaf");
  });

  it("holds things above what carries the model and refuses them by the depth", () => {
    const above = (distance: number): readonly IAutoMovieModelRelation[] => [{ type: "above", things: ["leaf"], distance }];
    const raised: Layout = { ...bolt(0), connections: [{ parent: { part: null, offset: { y: 1.2 } }, child: { part: "leaf" } }, bolt(0).connections[1]!] };
    assert.deepEqual(findings(raised, above(0.2)), []);
    refused(findings(raised, above(0.25)), 0.05, "leaf");
    refused(findings(bolt(0), above(0)), 1, "leaf reaches 1 m below");
  });

  it("refuses a name the model does not have", () => {
    const found: readonly Finding[] = findings(post(0.1, 0), [{ type: "apart", things: ["ghost"], from: ["plate"] }]);
    assert.equal(found.length, 1);
    assert.match(found[0]!.reason, /ghost/);
  });
});
