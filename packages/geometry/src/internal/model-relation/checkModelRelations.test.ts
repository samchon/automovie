import type { IAutoMovieModelRelation } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import type { IModelInput } from "../model-runtime/IModelInput";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { assembleTestModel } from "../test/model/assembleTestModel";
import { checkModelRelations } from "./checkModelRelations";

type Finding = ModelIssues["errors"][number];
type Layout = Pick<IModelInput, "parts" | "connections"> & Partial<Pick<IModelInput, "joints" | "repeats" | "sites">>;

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
  checkModelRelations(assembleTestModel(input), relations, input.repeats ?? [], issues);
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

  it("keeps a mark without thickness on its carrier and off its neighbours", () => {
    // A mark of 100 by 60 mm on a tilted deck, whose right edge lies 20 mm from a cap flush with the deck's top.
    const marked: Layout = {
      parts: [
        box("deck", 0.4, 0.02, 0.3),
        { id: "mark", shape: { type: "sheet", outline: [{ x: -0.05, y: -0.03 }, { x: 0.05, y: -0.03 }, { x: 0.05, y: 0.03 }, { x: -0.05, y: 0.03 }] } },
        box("cap", 0.04, 0.02, 0.04),
      ],
      connections: [
        { parent: { part: null, turn: { x: 17, z: 31 } }, child: { part: "deck" } },
        { parent: { part: "deck", align: { y: "max" }, turn: { x: -90 } }, child: { part: "mark" } },
        { parent: { part: "deck", offset: { x: 0.09 } }, child: { part: "cap" } },
      ],
    };
    const apart = (distance: number): IAutoMovieModelRelation => ({ type: "apart", things: ["mark"], from: ["cap"], distance });
    assert.deepEqual(findings(marked, [{ type: "on", things: ["mark"], of: "deck" }, apart(0.02 - 1e-9)]), []);
    refused(findings(marked, [apart(0.025)]), 0.005, "mark", "cap");
  });

  it("takes a round site by its circle and not by its middle", () => {
    // A disc of 200 mm across on the plate of 400 mm. Beside a length the radius is that of a bar.
    const disc = (x: number, length?: number): Layout => ({
      ...post(-0.15, 0),
      sites: [{ id: "disc", at: { part: "plate", align: { y: "max" }, offset: { x } }, radius: 0.1, ...(length ? { length } : {}) }],
    });
    const on = (margin: number): readonly IAutoMovieModelRelation[] => [{ type: "on", things: [{ site: "disc" }], of: "plate", margin }];
    const apart: readonly IAutoMovieModelRelation[] = [{ type: "apart", things: [{ site: "disc" }], from: ["post"], distance: 0.05 }];
    assert.deepEqual(findings(disc(0.08), on(0.02 - 1e-9)), []);
    refused(findings(disc(0.12), on(0)), 0.02, "disc", "over the edge");
    // The post ends at -0.125 m and the disc at -0.1 m.
    refused(findings(disc(0), apart), 0.025, "disc", "post");
    assert.deepEqual(findings(disc(0.12, 0.1), on(0.03 - 1e-9)), []);
  });

  it("compares two things at the end of the joint between them", () => {
    // At 90 degrees the leaf's end stands at 300 mm, 40 mm before the wall.
    const apart = (distance: number): readonly IAutoMovieModelRelation[] => [{ type: "apart", things: ["leaf"], from: ["wall"], distance }];
    assert.deepEqual(findings(door(90), apart(0.04)), []);
    refused(findings(door(90), apart(0.05)), 0.01, "leaf", "wall", "hinge at 90");
    assert.deepEqual(findings(door(45), apart(0.05)), []);
  });

  it("finds what fails between the ends of a joint, and asks a stated pose alone", () => {
    // Over 180 degrees the leaf passes the wall in the middle of its travel, 40 mm before it.
    const apart = (poses?: IAutoMovieModelRelation["poses"]): readonly IAutoMovieModelRelation[] =>
      [{ type: "apart", things: ["leaf"], from: ["wall"], distance: 0.05, ...(poses ? { poses } : {}) }];
    refused(findings(door(180), apart()), 0.01, "leaf", "wall", "hinge at 90");
    assert.deepEqual(findings(door(180), apart([[], [{ joint: "hinge", at: [180] }]])), []);
    refused(findings(door(180), apart([[{ joint: "hinge", at: [90] }]])), 0.01, "hinge at 90");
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

  it("names what left a part out as the cause, and measures the relations of the rest", () => {
    const issues: ModelIssues = new ModelIssues();
    issues.tell("model.assembly", "range", ["parts", 2, "shape"], "Too small");
    issues.block("cap", 0);
    const { parts, connections } = post(0.1, 0.003);
    checkModelRelations(assembleTestModel({
      id: "rig", family: "box", name: "rig", stands: false, dimensions: {}, parts, connections,
      provenance: { models: {}, bands: {}, figures: {}, units: {} },
      sites: [], joints: [], materials: [], images: [], fragments: [], lines: [], physics: { mass: 3, material: "wood" },
    }), [{ type: "on", things: ["cap"], of: "post" }, { type: "on", things: ["post"], of: "plate" }], [], issues, [1, 4]);
    const [first, lost, measured] = issues.errors;
    assert.equal(issues.errors.length, 3);
    assert.deepEqual(lost!.segments, ["relations", 1]);
    assert.deepEqual(lost!.causes, [first]);
    assert.deepEqual(measured!.segments, ["relations", 4]);
  });

  it("keeps things clear of a fixed room plane such as a wall or ceiling across joint travel", () => {
    // A ring sliding along X at z = 0 with radius 0.04 m clears a backing wall at z = -wallGap.
    const ringLayout = (depth: number): Layout => ({
      parts: [box("ring", 0.02, 0.08, depth)],
      connections: [{ parent: { part: null }, child: { part: "ring" } }],
      joints: [{
        id: "slide",
        kind: "slider",
        at: { part: null, facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } } },
        travel: 0.4,
        carries: ["ring"],
      }],
    });
    const wall = (gap: number, distance?: number): readonly IAutoMovieModelRelation[] => [{
      type: "clear",
      things: ["ring"],
      normal: { x: 0, y: 0, z: 1 },
      offset: -gap,
      ...(distance === undefined ? {} : { distance }),
    }];
    assert.deepEqual(findings(ringLayout(0.08), wall(0.04)), []);
    refused(findings(ringLayout(0.08), wall(0.03)), 0.01, "ring", "past", "the plane");
    refused(findings(ringLayout(0.08), wall(0.04, 0.005)), 0.005, "ring", "from", "the plane");

    // A hanging shade swinging about a ceiling hook at y = 0 stays below the ceiling plane y <= 0.
    const pendant = (cord: number, shadeWidth: number, travel: number): Layout => ({
      parts: [box("shade", shadeWidth, 0.1, shadeWidth)],
      connections: [{ parent: { part: null, offset: { y: -cord } }, child: { part: "shade", align: { y: "max" } } }],
      joints: [{
        id: "sway",
        kind: "hinge",
        at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
        travel,
        reverse: travel,
        carries: ["shade"],
      }],
    });
    const ceiling: readonly IAutoMovieModelRelation[] = [{
      type: "clear",
      things: ["shade"],
      normal: { x: 0, y: -1, z: 0 },
    }];
    // At 30 deg with cord 0.4 m and half-width 0.15 m: top corner y = -0.4*cos(30) + 0.15*sin(30) < 0.
    assert.deepEqual(findings(pendant(0.4, 0.3, 30), ceiling), []);
    // At 60 deg: top corner y = -0.2*cos(60) + 0.3*sin(60) = -0.1 + 0.3*sqrt(3)/2 > 0.
    const rise: number = -0.2 * cosBinary64(Math.PI / 3) + 0.3 * sinBinary64(Math.PI / 3);
    refused(findings(pendant(0.2, 0.6, 60), ceiling), rise, "shade", "past", "the plane", "sway at");
  });

  it("moves a plane with its named carrier part across shared joint motion", () => {
    // A cabin roof swinging 30 deg on a hanger carries a sliding door leaf along Z.
    // The leaf must stay within [-halfLength, +halfLength] of the cabin even while the cabin swings.
    const cabin = (halfLength: number, leafLength: number): Layout => ({
      parts: [
        box("roof", 0.8, 0.05, 2 * halfLength),
        box("frontLeaf", 0.02, 0.6, leafLength),
        box("rearLeaf", 0.02, 0.6, leafLength),
      ],
      connections: [
        { parent: { part: null, offset: { y: -1.5 } }, child: { part: "roof", align: { y: "max" } } },
        { parent: { part: null, offset: { x: 0.41, y: -2.1 } }, child: { part: "frontLeaf", align: { x: "min", y: "min", z: "min" } } },
        { parent: { part: null, offset: { x: 0.41, y: -2.1 } }, child: { part: "rearLeaf", align: { x: "min", y: "min", z: "max" } } },
      ],
      joints: [
        {
          id: "hanger",
          kind: "hinge",
          at: { part: null, facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } } },
          travel: 30,
          reverse: 30,
          carries: ["roof"],
        },
        {
          id: "frontDoor",
          kind: "slider",
          at: { part: "frontLeaf", axes: "model", facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } } },
          travel: leafLength,
          carries: ["frontLeaf"],
          rides: "hanger",
        },
        {
          id: "rearDoor",
          kind: "slider",
          at: { part: "rearLeaf", axes: "model", facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } } },
          travel: leafLength,
          carries: ["rearLeaf"],
          rides: "hanger",
        },
      ],
    });
    const ends = (halfLength: number): readonly IAutoMovieModelRelation[] => [
      { type: "clear", things: ["frontLeaf"], of: "roof", normal: { x: 0, y: 0, z: -1 }, offset: -halfLength },
      { type: "clear", things: ["rearLeaf"], of: "roof", normal: { x: 0, y: 0, z: 1 }, offset: -halfLength },
    ];
    // Fully open leaf reaches z = 2 * 0.5 = 1.0 <= 1.0 (even when hanger swings 30 deg).
    assert.deepEqual(findings(cabin(1.0, 0.5), ends(1.0)), []);
    // Leaf reaching z = 1.1 overhangs halfLength = 1.0 by 0.1 m on both ends.
    const found: readonly Finding[] = findings(cabin(1.0, 0.55), ends(1.0));
    assert.equal(found.length, 2);
    for (const item of found) {
      assert.ok(Math.abs(Number(item.value) - 0.1) < 1e-9, `${item.value}`);
      assert.ok(item.reason.includes("the plane of roof"), item.reason);
    }
  });

  it("normalizes oblique normals, matches explicit poses with branch pruning, and refuses invalid planes", () => {
    // Box of 0.2 m sliding along +X from x = 0 to x = 0.5 against oblique plane (3x + 4y)/5 >= -0.2.
    const slider: Layout = {
      parts: [box("block", 0.2, 0.2, 0.2)],
      connections: [{ parent: { part: null }, child: { part: "block" } }],
      joints: [{
        id: "slide",
        kind: "slider",
        at: { part: null, facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } } },
        travel: 0.5,
        carries: ["block"],
      }],
    };
    // At slide = 0.5, block center is (-0.5, 0, 0), corner (-0.6, -0.1, 0) has dot((0.6, 0.8, 0), p) = -0.44.
    const oblique: IAutoMovieModelRelation = {
      type: "clear",
      things: ["block"],
      normal: { x: 3, y: 4, z: 0 },
      offset: -0.2,
      distance: 0.05,
    };
    const pruned: readonly Finding[] = findings(slider, [oblique]);
    const explicit: readonly Finding[] = findings(slider, [{ ...oblique, poses: [[], [{ joint: "slide", at: [0.5] }]] }]);
    refused(pruned, 0.29, "block", "the plane", "slide at 0.5");
    assert.ok(Math.abs(Number(pruned[0]!.value) - Number(explicit[0]!.value)) < 1e-12);
    // Passing oblique plane is pruned cleanly with zero findings.
    assert.deepEqual(findings(slider, [{ ...oblique, offset: -0.5, distance: 0.05 }]), []);

    // Invalid plane parameters produce findings.
    assert.equal(findings(slider, [{ type: "clear", things: ["block"], normal: { x: 0, y: 0, z: 0 } }]).length, 1);
    assert.equal(findings(slider, [{ type: "clear", things: ["block"], normal: { x: 0, y: 1, z: 0 }, offset: Infinity }]).length, 1);
    assert.equal(findings(slider, [{ type: "clear", things: ["block"], normal: { x: 0, y: 1, z: 0 }, distance: -0.1 }]).length, 1);
    assert.equal(findings(slider, [{ type: "clear", things: ["block"], of: "ghost", normal: { x: 0, y: 1, z: 0 } }]).length, 1);
  });

  it("is invariant to subnormal and large positive scalings of the plane normal", () => {
    // Sphere of radius 0.1 centered at (1, 1, 0) has signed projection sqrt(2) - 0.1 along (1, 1, 0)/sqrt(2).
    // With offset 1.6, true clearance is sqrt(2) - 0.1 - 1.6 < 0 (missing = 1.7 - sqrt(2)).
    const ball: Layout = {
      parts: [{ id: "orb", shape: { type: "sphere", radius: 0.1 } }],
      connections: [{ parent: { part: null, offset: { x: 1, y: 1, z: 0 } }, child: { part: "orb" } }],
    };
    const expectedMissing: number = 1.6 + 0.1 - Math.SQRT2;
    const scales: readonly number[] = [Number.MIN_VALUE, 1e-300, 1, 1e300];
    for (const s of scales) {
      const found: readonly Finding[] = findings(ball, [{
        type: "clear",
        things: ["orb"],
        normal: { x: s, y: s, z: 0 },
        offset: 1.6,
      }]);
      refused(found, expectedMissing, "orb", "past", "the plane");
      // Passing offset just below sqrt(2) - 0.1 clears identically at every scale.
      assert.deepEqual(
        findings(ball, [{
          type: "clear",
          things: ["orb"],
          normal: { x: s, y: s, z: 0 },
          offset: Math.SQRT2 - 0.15,
        }]),
        [],
      );
    }
  });
});
