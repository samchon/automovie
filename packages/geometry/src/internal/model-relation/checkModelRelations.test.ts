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

/**
 * A back and a seat, `gap` apart. Each turns about an axle 80 mm behind its inner edge
 * and 60 mm under its top, so its inner corner goes round a circle of 100 mm.
 */
const pads = (gap: number, both: boolean, reverse: number = 20): Layout => ({
  parts: [box("back", 0.3, 0.1, 0.7), box("seat", 0.3, 0.1, 0.4)],
  connections: [
    { parent: { part: null, offset: { y: 0.4, z: -gap / 2 } }, child: { part: "back", align: { y: "max", z: "max" } } },
    { parent: { part: null, offset: { y: 0.4, z: gap / 2 } }, child: { part: "seat", align: { y: "max", z: "min" } } },
  ],
  joints: [
    {
      id: "back-turn", kind: "hinge", carries: ["back"], rides: null, travel: 85, ...(reverse && { reverse }),
      at: { part: null, offset: { y: 0.34, z: -gap / 2 - 0.08 }, facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } } },
    },
    ...(both ? [{
      id: "seat-turn", kind: "hinge" as const, carries: ["seat"], rides: null, travel: 60,
      at: { part: null, offset: { y: 0.34, z: gap / 2 + 0.08 }, facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } } },
    }] : []),
  ],
});

/** An arm of 170 by 30 mm that turns without an end, before a block that starts at 175 mm. */
const crank = (ratio?: number): Layout => ({
  parts: [box("arm", 0.02, 0.17, 0.03), box("block", 0.05, 0.05, 0.05), box("mate", 0.02, 0.05, 0.02)],
  connections: [
    { parent: { part: null }, child: { part: "arm", align: { y: "min" } } },
    { parent: { part: null, offset: { z: 0.2 } }, child: { part: "block" } },
    { parent: { part: null, offset: { x: 0.1 } }, child: { part: "mate" } },
  ],
  joints: [
    { id: "crank", kind: "crank", at: { part: null, facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } } }, carries: ["arm"], rides: null },
    ...(ratio === undefined ? [] : [{
      id: "gear", kind: "crank" as const, carries: ["mate"], rides: null, follows: { type: "ratio" as const, id: "crank", ratio },
      at: { part: null, offset: { x: 0.1 }, facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } } },
    }]),
  ],
});

/** A round post whose top lies in a rail that is 40 mm high about a height of one metre. */
const railed = (radius: number, top: number): Layout => ({
  parts: [
    box("rail", 1, 0.04, 0.04),
    { id: "post", shape: { type: "strut", radius, from: { part: null, offset: { x: 0.3 } }, to: { part: null, offset: { x: 0.3, y: top } } } },
  ],
  connections: [{ parent: { part: null, offset: { y: 1 } }, child: { part: "rail" } }],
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

  it("finds the closest pass within the travel of one joint", () => {
    // The corner reaches 100 mm before its axle when it is level with it, 20 mm past the edge.
    const apart = (through?: true): readonly IAutoMovieModelRelation[] => [{ type: "apart", things: ["back"], from: ["seat"], ...(through && { through }) }];
    assert.deepEqual(findings(pads(0.015, false), apart()), []);
    refused(findings(pads(0.015, false), apart(true)), 0.005, "back-turn at 36.8", "enters");
    assert.deepEqual(findings(pads(0.0201, false), apart(true)), []);
  });

  it("finds the closest pass over the travels of two joints together", () => {
    // Both corners level leave 50 - 2 * 20 mm.
    const apart = (distance: number): readonly IAutoMovieModelRelation[] => [{ type: "apart", things: ["back"], from: ["seat"], distance, through: true }];
    assert.deepEqual(findings(pads(0.05, true), apart(0.0099)), []);
    const [found] = findings(pads(0.05, true), apart(0.015));
    assert.ok(Math.abs(Number(found!.value) - 0.005) < 1e-6, `${found!.value}`);
    assert.match(found!.reason, /back-turn at 36\.\d+ and seat-turn at 36\./);
  });

  it("reads a whole turn of a joint without an end, with what follows it", () => {
    const apart = (distance: number, from: string): readonly IAutoMovieModelRelation[] => [{ type: "apart", things: ["arm"], from: [from], distance, through: true }];
    const pass: number = 0.175 - Math.hypot(0.17, 0.015);
    assert.deepEqual(findings(crank(), apart(pass - 1e-6, "block")), []);
    refused(findings(crank(), apart(0.005, "block")), 0.005 - pass, "arm", "block");
    // The two turn in planes 80 mm apart.
    assert.deepEqual(findings(crank(-2), apart(0.0799, "mate")), []);
    assert.match(findings(crank(1.5), apart(0, "mate"))[0]!.reason, /gear is not back after a turn of crank/);
  });

  it("keeps the height of what turns through its whole travel", () => {
    // The inner lower corner lies 80 mm before its axle and 40 mm under it.
    const lowest: number = 0.34 - Math.hypot(0.08, 0.04);
    const above = (distance: number): readonly IAutoMovieModelRelation[] => [{ type: "above", things: ["back"], distance, through: true }];
    // It is lowest under the axle, at 63.43 of the 85 degrees.
    refused(findings(pads(0.05, false, 0), above(0.3)), 0.3 - lowest, "back-turn at 63.4");
  });

  it("holds one end of a part inside another part, without the rest of it", () => {
    const inside = (end: IAutoMovieModelRelation.IEnd["end"], margin: number): readonly IAutoMovieModelRelation[] =>
      [{ type: "inside", things: [{ part: "post", end }], of: "rail", margin }];
    assert.deepEqual(findings(railed(0.01, 1), inside("y-max", 0.01)), []);
    refused(findings(railed(0.01, 0.97), inside("y-max", 0)), 0.01, "the y-max end of post", "rail");
    refused(findings(railed(0.025, 1), inside("y-max", 0)), 0.005, "the y-max end of post");
    refused(findings(railed(0.01, 1), inside("y-min", 0)), 0.98, "the y-min end of post");
    refused(findings(railed(0.01, 1), [{ type: "inside", things: ["post"], of: "rail" }]), 0.98, "post");
  });

  it("takes the whole of a slanted end", () => {
    // The top falls 20 degrees across 100 mm about a height of half a metre.
    const fall: number = 0.05 * Math.tan(Math.PI / 9);
    const section = (y: number, slope: number) => [[-0.05, -0.05], [0.05, -0.05], [0.05, 0.05], [-0.05, 0.05]]
      .map(([x, z]) => ({ x: x!, y: y + x! * slope, z: z! }));
    const layout: Layout = {
      parts: [{ id: "post", shape: { type: "loft", outer: [section(0, 0), section(0.5, fall / 0.05)] } }, box("cap", 0.2, 0.1, 0.2)],
      connections: [{ parent: { part: null }, child: { part: "post" } }, { parent: { part: null, offset: { y: 0.55 } }, child: { part: "cap" } }],
    };
    refused(findings(layout, [{ type: "inside", things: [{ part: "post", end: "y-max" }], of: "cap" }]), fall, "the y-max end of post");
  });

  it("measures the distance to the face of an end and not to its corners", () => {
    refused(findings(post(0, 0.01), [{ type: "apart", things: [{ part: "plate", end: "y-max" }], from: ["post"], distance: 0.012 }]), 0.002, "stands 0.01 m from");
  });

  it("holds the end of each copy of a repeated part", () => {
    const layout: Layout = keys(0.05);
    const inside: IAutoMovieModelRelation = { type: "inside", things: [{ part: "key", end: "y-min" }], of: "board" };
    // The keys stand on the board, the outer two past its ends.
    const found: readonly Finding[] = findings(layout, [inside]);
    assert.equal(found.length, 2);
    for (const { value } of found) assert.ok(Math.abs(Number(value) - 0.01) < 1e-9, `${value}`);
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
