import type { IAutoMovieCompilerQueryContext, IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelDraw } from "../model-draw/IModelDraw";
import { drawModel } from "../model-draw/drawModel";
import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IModelInput } from "./IModelInput";
import { ModelIssues } from "./ModelIssues";
import { bindModel } from "./bindModel";
import { modelJoints } from "./modelJoints";
import { placeModel } from "./placeModel";

type Member = IAutoMovieCompilerQueryContext.IMember<IAutoMovieModelDeclaration>;
type Part = IAutoMovieModelDeclaration["parts"][number];

const DRAW: IModelDraw = {
  dimensions: { rise: 0.2, half: 0.5, weight: 3 },
  provenance: { models: {}, bands: {}, figures: {}, units: { rise: "m", half: "", weight: "kg" } },
};
const rise = { dimension: "rise" };
const half = { dimension: "half" };
const weight = { dimension: "weight" };

function bind(declared: object, models: Record<string, string> = {}): { input: IModelInput; issues: ModelIssues } {
  const fields: Record<string, unknown> = { name: "thing", draw: { family: "thing" }, parts: [], ...declared };
  const member = {
    id: "thing",
    field: (name: string): unknown => Object.hasOwn(fields, name) ? { value: fields[name] } : undefined,
  } as unknown as Member;
  const issues = new ModelIssues();
  const draw: IModelDraw = { ...DRAW, provenance: { ...DRAW.provenance, models } };
  const input = bindModel({} as IAutoMovieCompilerQueryContext, member, [], draw,
    (): never => assert.fail("no other model is read"), issues);
  return { input, issues };
}

test("named rows bind before coatings, fit coverage, course placement and joint ownership", () => {
  const shape = { type: "box", width: 1, height: 1, depth: 1 };
  const support = { id: "support", shape, material: "plain{row}" };
  const pane = { id: "panel{row}", shape: { ...shape, width: { dimension: "{row}" } } };
  for (const value of [3, 5, 3]) {
    const group = {
      index: "row", first: 1, count: { name: "rows", value, least: 1, reason: "A positive count." },
      each: {
        parts: [pane],
        carries: { swing: ["panel{row}"] }, fitParts: { 0: ["panel{row}"] },
        walls: { deck: ["panel{row}"] }, places: { marker: [{ part: "panel{row}" }] },
      },
      afterFirst: { connections: [{
        parent: { part: "panel{row.previous}" }, child: { part: "panel{row}" },
      }] },
      atLast: { sites: [{ id: "end", at: { part: "panel{row.last}" } }] },
    };
    const names = Array.from({ length: value }, (_, i) => "panel" + (i + 1));
    const input = {
      parts: [support, { id: "marker", shape }],
      sites: [{ id: "deck", at: { part: "support" }, cover: { clear: [] } }],
      joints: [{ id: "swing", at: { part: "support" }, carries: [] }],
      fits: [{ parts: ["support"] }],
      repeats: [{ parts: ["marker"], course: { type: "places", places: [] } }],
      coats: { panel2: "#112233" },
    };
    const grouped = bind({ ...input, groups: [group] });
    const explicit = bind({
      ...input,
      parts: [...input.parts, ...names.map((id, i) => ({ id, shape: { ...shape, width: i + 1 } }))],
      sites: [{ ...input.sites[0], cover: { clear: names } }, { id: "end", at: { part: names.at(-1) } }],
      joints: [{ ...input.joints[0], carries: names }],
      fits: [{ parts: ["support", ...names] }],
      repeats: [{ parts: ["marker"], course: { type: "places", places: names.map((part) => ({ part })) } }],
      connections: names.slice(1).map((part, i) => ({ parent: { part: names[i] }, child: { part } })),
    });
    assert.deepEqual(grouped.issues.errors, []);
    for (const field of ["parts", "sites", "joints", "fits", "repeats", "connections"] as const)
      assert.deepEqual(grouped.input[field], explicit.input[field]);
    assert.equal(grouped.input.parts[0]!.material, "plain{row}");
    assert.equal(grouped.input.parts[3]!.color, "#112233");
  }
});

test("nested groups extend both sides of original relations in active member order", () => {
  const count = { name: "rows", value: 3, least: 1, reason: "A positive count." };
  const relations = [
    { type: "apart", things: [], from: [] },
    { type: "apart", things: [{ site: "tip" }], from: ["base"], distance: rise },
  ] as const;
  const groups: IAutoMovieModelDeclaration.IGroup[] = [{
    index: "row", count,
    each: { groups: [{
      index: "slot", count, first: 1,
      enabled: { operator: ">", left: { dimension: "{row}" }, right: 0 },
      atFirst: {
        relationThings: { 0: ["pin{row}-{slot}"], 1: ["pin{row}-{slot}"] },
        relationFrom: { 0: ["pin{row}-{slot}"] },
      },
      atLast: { relationFrom: { 1: ["stop{row}-{slot}"] } },
    }] },
  }, { index: "unused", count, enabled: 0, each: { relationFrom: { 9: ["missing"] } } }];
  const grouped = bind({ relations, groups });
  const explicit = bind({ relations: [
    { type: "apart", things: ["pin1-1", "pin2-1"], from: ["pin1-1", "pin2-1"] },
    { type: "apart", things: [{ site: "tip" }, "pin1-1", "pin2-1"],
      from: ["base", "stop1-3", "stop2-3"], distance: 0.2 },
  ] });
  assert.deepEqual(grouped.issues.errors, []);
  assert.deepEqual(grouped.input.relations, explicit.input.relations);
  assert.deepEqual(bind({ relations }).input.relations, [
    { type: "apart", things: [], from: [] },
    { type: "apart", things: [{ site: "tip" }], from: ["base"], distance: 0.2 },
  ]);
});

test("relation additions reject incompatible or generated targets without losing valid entries", () => {
  const count = { name: "rows", value: 1, least: 1, reason: "A positive count." };
  const { input, issues } = bind({
    relations: [{ type: "above", things: ["fixed"] }],
    groups: [{ index: "i", count, each: {
      relations: [{ type: "apart", things: ["bar{i}"], from: ["base"] }],
      relationThings: { 0: ["bar{i}"], 1: ["wrong"] },
      relationFrom: { 0: ["wrong"], 1: ["wrong"] },
    } }],
  });
  assert.deepEqual(issues.errors.map(({ kind, segments }) => [kind, segments]), [
    ["reference", ["groups", "relationThings", "1"]],
    ["reference", ["groups", "relationFrom", "0"]],
    ["reference", ["groups", "relationFrom", "1"]],
  ]);
  assert.deepEqual(input.relations, [
    { type: "above", things: ["fixed", "bar0"] },
    { type: "apart", things: ["bar0"], from: ["base"] },
  ]);
});

test("an inactive count reads no row, and repeated rejected counts keep the original input once", () => {
  const shape = { type: "box", width: 1, height: 1, depth: 1 };
  const group = {
    when: { axis: "style", option: "on" },
    index: "i", count: { name: "number", value: 1.25, least: 1, most: 4, reason: "Whole rows." },
    each: { parts: [{ id: "row{i}", shape: { ...shape, depth: { dimension: "missing" } } }] },
    empty: { parts: [{ id: "flat", shape }] },
  };
  for (const style of ["off", "on", "off"]) {
    const { input, issues } = bind({
      parts: [{ id: "fixed", shape }], groups: [group, { ...group, empty: undefined }],
    }, { style });
    assert.deepEqual(input.parts.map((part) => part.id), style === "on" ? ["fixed", "flat"] : ["fixed"]);
    assert.deepEqual(issues.errors.map(({ segments, value, reason }) => [segments, value, reason]),
      style === "on" ? [[["groups", 0, "count", "number"], 1.25, "Whole rows."]] : []);
  }
});

test("carrier references follow generated and selected joints, preserving each missing rider at the root", () => {
  const lateral = { x: { operator: "-", left: 0, right: half }, y: 0, z: rise };
  const joint = { kind: "ball", at: { part: null }, lateral, carries: ["panel"], rides: null };
  for (const style of ["off", "on", "off"]) {
    const { input, issues } = bind({
      parts: ["panel", "left", "right"].map((id) => ({ id, shape: { type: "sphere", radius: 1 } })),
      groups: [{
        index: "i", count: { name: "pivots", value: 1, least: 1, reason: "A pivot." },
        each: { joints: [{ ...joint, id: "pivot{i}" }] },
      }],
      joints: [{ ...joint, id: "rail", carries: [], when: { axis: "style", option: "on" } }],
      jointReferences: [
        { part: "left", joint: "rail" }, { part: "panel", joint: "pivot0" }, { part: "right", joint: "rail" },
      ],
    }, { style });
    assert.deepEqual(input.parts.map(({ id }) => id), ["panel", "left", "right"]);
    const pivot = input.joints.at(-1)!;
    assert.ok(pivot.kind === "ball");
    assert.deepEqual(pivot.lateral, { x: -0.5, y: 0, z: 0.2 });
    assert.deepEqual(pivot.carries, ["panel"]);
    assert.deepEqual(issues.errors.map(({ producer, kind, segments, value, reason }) =>
      [producer, kind, segments, value, reason]), style === "on" ? [] : [
      ["model.bind", "reference", ["jointReferences", 0, "joint"], "rail", "left rides rail, which is no joint of the build."],
      ["model.bind", "reference", ["jointReferences", 2, "joint"], "rail", "right rides rail, which is no joint of the build."],
    ]);
  }
  assert.equal(refusal({ joints: [{ ...joint, id: "a", lateral: { ...lateral, z: { dimension: "lost" } } }] }).at,
    "joints.0.lateral.z");
});

test("bound symmetry values skip locked axes and invert midline turns after evaluating their directions", () => {
  const spin = { coordinate: { of: "pivot" }, factor: -1, offset: 0 };
  const twist = { ...spin, coordinate: { of: "socket", axis: "twist" } };
  const map = { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } };
  for (const extent of [0, 0.5, 0]) {
    const least = { operator: "*", left: -1, right: extent };
    const free = { operator: ">", left: extent, right: least };
    const axis = { operator: "-", left: half, right: extent };
    const enabled = { operator: "-", left: 1, right: { operator: ">", left: axis, right: 0 } };
    const { input, issues } = bind({
      rig: { symmetries: [{ id: "side", map, parts: [], values: [
        { ...twist, enabled: free },
        { ...spin, enabled: 0, factor: { dimension: "absent" } },
      ] }] },
      groups: [{
        index: "i", count: { name: "pivots", value: 1, least: 1, reason: "One pivot." },
        each: { symmetries: { side: { values: [{ ...spin, enabled }] } } },
      }],
    });
    assert.deepEqual(issues.errors, []);
    assert.deepEqual(input.rig!.symmetries![0]!.values, extent === 0 ? [] : [twist, spin]);
  }
  const invalid = bind({ rig: { symmetries: [{ id: "side", map, parts: [], values: [
    { ...spin, enabled: 0 }, { ...spin, enabled: 2 }, { ...spin, enabled: rise },
    { ...spin, enabled: { dimension: "absent" } }, spin,
  ] }] } });
  assert.deepEqual(invalid.issues.errors.map(({ segments }) => segments),
    [1, 2, 3].map((i) => ["rig", "symmetries", 0, "values", i, "enabled"]));
  assert.deepEqual(invalid.input.rig!.symmetries![0]!.values, [spin]);
});

test("a sheet and a joint with the same id carry their own members", () => {
  const shape = { type: "box", width: 1, height: 1, depth: 0.01 };
  const yields = {
    type: "sheet", along: "y", fabric: { bending: 1 }, source: "Test cloth.",
    held: ["hook"], carries: ["badge"],
  };
  const { input, issues } = bind({
    parts: [{ id: "net", shape, yields }],
    joints: [{ id: "net", at: { part: "net" }, carries: ["rail"] }],
    groups: [{
      index: "i", count: { name: "loops", value: 2, least: 1, reason: "At least one loop." },
      each: {
        held: { net: ["loop{i}"] }, sheetCarries: { net: ["strand{i}"] }, carries: { net: ["anchor{i}"] },
      },
    }],
  });
  assert.deepEqual(issues.errors, []);
  assert.deepEqual(input.parts[0]!.yields, {
    ...yields, held: ["hook", "loop0", "loop1"], carries: ["badge", "strand0", "strand1"],
  });
  assert.deepEqual(input.joints[0]!.carries, ["rail", "anchor0", "anchor1"]);
  assert.deepEqual(yields.carries, ["badge"]);
});

test("counted drawing bodies keep the authored prefix and bind each pair on its own turn", () => {
  const box = { type: "bevel", width: 1, height: 1, depth: 1, inset: 0.1 };
  const face = (angle: unknown) => [{ form: box, turn: { y: angle } }, { form: box, reach: { z: rise } }];
  const template = { part: "hub", form: { type: "group", bodies: [{ form: box }] } };
  const group = (value: number) => ({
    index: "i", count: { name: "arms", value, least: 2, reason: "Whole arms." },
    each: { drawingBodies: { hub: face({ operator: "*", left: 30, right: { dimension: "{i}" } }) } },
  });
  for (const value of [2, 3, 1.5]) {
    const grouped = bind({ drawings: [template], groups: [group(value)] });
    const expected = bind({ drawings: [{ part: "hub", form: { type: "group", bodies: [
      ...template.form.bodies, ...(value >= 2 ? [...face(0), ...face(30)] : []), ...(value === 3 ? face(60) : []),
    ] } }] });
    assert.deepEqual(grouped.input.drawings, expected.input.drawings);
    assert.deepEqual(grouped.issues.errors.map(({ kind }) => kind), value >= 2 ? [] : ["range"]);
    assert.equal(template.form.bodies.length, 1);
  }
  assert.deepEqual(bind({ groups: [{ ...group(2), each: {} }] }).input.drawings, undefined);
  assert.deepEqual(bind({ groups: [group(2)] }).issues.errors.map(({ segments }) => segments),
    [["groups", "drawingBodies", "hub"]]);
});

test("a bend owns its added carriers and bound lines even when declared after the group", () => {
  const count = { name: "pairs", value: 2, least: 1, reason: "Whole pairs." };
  const bend = { id: "beam", part: "rod", carries: ["handle"] };
  const joint = { id: "beam", carries: ["wheel"] };
  const line = (i: string) => ({
    id: "line" + i, from: { part: "rod" }, to: { part: "guide" + i }, radius: rise,
  });
  const grouped = bind({
    joints: [joint], lines: [line("Base")],
    groups: [{ index: "i", count, each: {
      lines: [line("{i}")], bendCarries: { beam: ["guide{i}"], "rod{i}": ["tip{i}"] },
      bends: [{ id: "rod{i}", part: "arm{i}" }],
    }, atLast: { bends: [bend] } }],
  });
  const explicit = bind({
    joints: [joint], lines: [line("Base"), line("0"), line("1")],
    bends: [
      { id: "rod0", part: "arm0", carries: ["tip0"] },
      { id: "rod1", part: "arm1", carries: ["tip1"] },
      { ...bend, carries: ["handle", "guide0", "guide1"] },
    ],
  });
  assert.deepEqual(grouped.issues.errors, []);
  assert.deepEqual(grouped.input.lines, explicit.input.lines);
  assert.deepEqual(grouped.input.bends, explicit.input.bends);
  assert.deepEqual(grouped.input.joints, explicit.input.joints);
  assert.deepEqual(bend.carries, ["handle"]);
  const absent = bind({ joints: [joint], groups: [{ index: "i", count,
    atFirst: { bendCarries: { beam: ["wrong"] } } }] });
  assert.deepEqual(absent.issues.errors.map(({ kind, segments }) => [kind, segments]),
    [["reference", ["groups", "bendCarries", "beam"]]]);
});

test("an enclosing index selects model groups before reading their counts", () => {
  const count = { name: "rows", value: 3, least: 1, reason: "Whole rows." };
  const distance = { operator: "-", left: { dimension: "{i}" }, right: 1 };
  const { input, issues } = bind({ groups: [{
    count, index: "i", each: { groups: [{
      index: "j", count, enabled: { operator: ">", left: 1,
        right: { operator: "*", left: distance, right: distance } },
      atFirst: { parts: [{ id: "row{i}", shape: { type: "box", width: 1, height: 1, depth: 1 } }] },
    }, {
      index: "unused", count: { ...count, value: -1 },
      enabled: { operator: ">", left: { dimension: "{i}" }, right: 2 },
    }] },
  }] });
  assert.deepEqual(issues.errors, []);
  assert.deepEqual(input.parts.map(({ id }) => id), ["row1"]);
});

test("a fixed count is published and its identical closed limit reports each rejected input once", () => {
  for (const value of [1, 2.5, 0, 4, 5]) for (const byChoice of [false, true]) {
    const limits = { rows: {
      unit: "", whole: true, minimum: 1, maximum: 4, required: true, source: "Whole rows.",
    } } as const;
    const draw = {
      family: "rail", units: { rows: "" }, fixed: { rows: value },
      ...(byChoice ? { choices: { style: { value: "plain", options: { plain: { limits } } } } } : { limits }),
    } as const;
    const grouped = {
      index: "i", count: { name: "rows", value, least: 1, most: 4, reason: "Whole rows." },
      each: { parts: [{ id: "row{i}", shape: { type: "box", width: 1, height: 1, depth: 1 } }] },
    };
    const fields: Record<string, unknown> = { draw, name: "rail", parts: [], groups: [
      grouped, { index: "j", count: { ...grouped.count, reason: "A separate count rule." } },
    ] };
    const member = {
      id: "rail",
      field: (key: string) => Object.hasOwn(fields, key) ? { value: fields[key] } : undefined,
    } as unknown as Member;
    const issues = new ModelIssues();
    const selected = issues.take<IModelDraw>(drawModel(draw), ["draw"]);
    const input = bindModel({} as IAutoMovieCompilerQueryContext, member, [], selected,
      () => assert.fail("no dependencies"), issues);
    if (value === 1 || value === 4) {
      assert.deepEqual(issues.errors, []);
      assert.equal(input.dimensions.rows, value);
      assert.equal(input.parts.length, value);
    } else {
      assert.deepEqual(issues.errors.map((finding) => [finding.segments, finding.value]), [
        [["fixed", "rows"], value], [["groups", 1, "count", "rows"], value],
      ]);
      assert.equal(issues.errors[1]!.reason, "A separate count rule.");
      assert.deepEqual(input.parts, []);
    }
  }
});

test("skin groups extend an original cover and append the closing tube after its neighbours", () => {
  const cover = (parts: string[], bones = parts) => ({ type: "cover", parts, bones } as const);
  const base = cover(["solid"], ["post"]);
  const chain = { type: "chain", bars: [{ part: "post", across: 0.1, along: 0.2 }] } as const;
  const parts = [
    { id: "crown", shape: { type: "skin", tubes: [chain, base] } },
    { id: "canopy", shape: { type: "skin", tubes: [] } },
  ];
  const groups: IAutoMovieModelDeclaration.IGroup[] = [{
    index: "i", count: { name: "ribs", value: 3, least: 3, reason: "A closed ring." },
    each: { skinCovers: { crown: { 1: { parts: ["sector-{i}"], bones: ["stem-{i}"] } } } },
    beforeLast: { skinTubes: { canopy: [cover(["rib-{i}", "rib-{i.next}"])] } },
    atLast: { skinTubes: {
      canopy: [cover(["rib-{i}", "rib-{i.first}"])],
      crown: [{ type: "chain", bars: [{ part: "stem-{i}", across: { dimension: "rise" }, along: 1 }] }],
    } },
  }];
  const grouped = bind({ parts, groups });
  const explicit = bind({ parts: [
    { id: "crown", shape: { type: "skin", tubes: [
      chain,
      cover(["solid", "sector-0", "sector-1", "sector-2"], ["post", "stem-0", "stem-1", "stem-2"]),
      { type: "chain", bars: [{ part: "stem-2", across: 0.2, along: 1 }] },
    ] } },
    { id: "canopy", shape: { type: "skin", tubes: [
      cover(["rib-0", "rib-1"]), cover(["rib-1", "rib-2"]), cover(["rib-2", "rib-0"]),
    ] } },
  ] });
  assert.deepEqual(grouped.issues.errors, []);
  assert.deepEqual(explicit.issues.errors, []);
  assert.deepEqual(grouped.input.parts, explicit.input.parts);
  assert.deepEqual(parts[0]!.shape.tubes, [chain, cover(["solid"], ["post"])]);
  assert.deepEqual(parts[1]!.shape.tubes, []);
});

test("skin additions report absent skins and reject non-cover and newly appended tube indices", () => {
  const count = { name: "rows", value: 1, least: 1, reason: "One row." };
  const chain = { type: "chain", bars: [{ part: "post", across: 1, along: 2 }] };
  const names = { parts: ["solid"], bones: ["post"] };
  const cover = { type: "cover", ...names };
  const post = { id: "post", shape: { type: "sphere", radius: 1 } };
  const { input, issues } = bind({
    parts: [post, { id: "wrap", shape: { type: "skin", tubes: [chain] } }],
    groups: [{
      index: "i", count, each: {
        skinTubes: { post: [cover], wrap: [cover] },
        skinCovers: { wrap: { 0: names, 1: names }, missing: { 0: names } },
      },
    }, { index: "j", count, enabled: 0, each: { skinCovers: { wrap: { 2: names } } } }],
  });
  assert.deepEqual(issues.errors.map(({ kind, segments }) => [kind, segments]), [
    ["reference", ["groups", "skinCovers", "wrap", "0"]],
    ["reference", ["groups", "skinCovers", "wrap", "1"]],
    ["reference", ["groups", "skinTubes", "post"]],
    ["reference", ["groups", "skinCovers", "missing"]],
  ]);
  assert.deepEqual(input.parts, [post, { id: "wrap", shape: { type: "skin", tubes: [chain, cover] } }]);
});

test("group outlines, holes and loft sections bind in the same order as explicit points", () => {
  const outer = [{ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 4 }];
  const spine = { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }], normal: { x: 1, y: 0, z: 0 } };
  const drawing = (points: readonly object[]) => ({
    part: "plate", form: { type: "sweep", sweep: {
      spine, stations: [{ at: 0, section: { type: "polygon", points } }],
    } },
  });
  const hole = (x: unknown, right: unknown) => [{ x, y: 1 }, { x, y: 2 }, { x: right, y: 1.5 }];
  const section = (z: unknown, side: number) => [
    { x: -side, y: -side, z }, { x: side, y: -side, z }, { x: 0, y: side, z },
  ];
  const plate = { id: "plate", shape: { type: "extrusion", depth: 1, outer } };
  const shell = { id: "shell", shape: { type: "loft", outer: [] } };
  const index = { dimension: "{i}" };
  const grouped = bind({
    parts: [plate, shell], drawings: [drawing(outer)],
    groups: [{
      index: "i", first: 1, count: { name: "rows", value: 2, least: 1, reason: "Whole rows." },
      each: {
        holes: { plate: [hole(index, { operator: "+", left: index, right: 0.5 })] },
        lofts: { shell: { outer: [section(index, 2)], inner: [section(index, 1)] } },
        outlines: { plate: [{ x: { operator: "-", left: 2, right: index }, y: 5 }] },
        sweepOutlines: { plate: [{ x: { operator: "-", left: 2, right: index }, y: 3 }] },
      },
    }],
  });
  const explicit = bind({
    parts: [
      { ...plate, shape: { ...plate.shape, holes: [hole(1, 1.5), hole(2, 2.5)],
        outer: [...outer, { x: 1, y: 5 }, { x: 0, y: 5 }] } },
      { ...shell, shape: { ...shell.shape,
        outer: [section(1, 2), section(2, 2)], inner: [section(1, 1), section(2, 1)] } },
    ],
    drawings: [drawing([...outer, { x: 1, y: 3 }, { x: 0, y: 3 }])],
  });
  assert.deepEqual(grouped.issues.errors, []);
  assert.deepEqual(explicit.issues.errors, []);
  assert.deepEqual(grouped.input, explicit.input);
  assert.equal(outer.length, 3);
  assert.deepEqual(shell.shape.outer, []);
});

test("reports each absent coat while retaining valid partial appearances on declared parts", () => {
  const shape = { type: "box", width: 1, height: 1, depth: 1 };
  const original = Object.freeze({ id: "post", shape, color: "#abcdef", roughness: 0.6 });
  const parts = [original, { ...original, id: "head" }, { ...original, id: "foot" }];
  const coats = Object.freeze({ post: { opacity: 0.3 }, absent: "#112233", head: "#000000", lost: {} });
  const { input, issues } = bind({ parts, coats });
  assert.deepEqual(issues.errors.map(({ segments, value }) => [segments, value]),
    [[["coats", "absent"], "absent"], [["coats", "lost"], "lost"]]);
  assert.deepEqual(input.parts, [{ ...original, opacity: 0.3 }, { ...parts[1], color: "#000000" }, parts[2]]);
  assert.deepEqual(bind({ parts }).input.parts, parts);
  const colors = { post: ["#222222", "#333333"], head: ["#aaaaaa", "#bbbbbb"] };
  const copies = bind({ parts, coats: { post: coats.post, head: coats.head },
    repeats: [{ parts: ["post", "head"], count: 2, course: { type: "line", along: "x" }, colors }],
  });
  assert.deepEqual(copies.issues.errors, []);
  assert.deepEqual(copies.input.repeats![0]!.colors, { post: colors.post, head: ["#000000"] });
  assert.deepEqual(colors.head, ["#aaaaaa", "#bbbbbb"]);
});

test("an empty cross group skips its pitch expression and preserves an independent line", () => {
  const shape = { type: "box", width: 1, height: 1, depth: 1 };
  for (const count of [0, 2, 0]) {
    const enabled = { operator: ">", left: count, right: 0 };
    const course = { type: "line", along: "y", align: "min" };
    const { input, issues } = bind({
      parts: [{ id: "bar", shape }, { id: "pin", shape, enabled }],
      repeats: [
        { parts: ["bar"], count: 3, spacing: 2, course },
        { parts: ["pin"], count: 3, spacing: 2, course, enabled,
          cross: { along: "x", count, spacing: { operator: "/", left: rise, right: count } } },
      ],
    });
    assert.deepEqual(issues.errors, []);
    assert.equal(input.parts.length, count ? 2 : 1);
    assert.equal(input.repeats!.length, count ? 2 : 1);
    if (count) assert.equal(input.repeats![1]!.cross?.spacing, 0.1);
  }
});

test("conditional contact pairs follow the copies of a shared repeat through edit and undo", () => {
  const contact = { x: 0, y: 1, z: 0 };
  const shape = { type: "box", width: 1, height: 1, depth: 1 };
  for (const threshold of [1, 0, 1]) {
    const { input, issues } = bind({
      parts: [
        { id: "base", shape: { ...shape, width: 12 } },
        { id: "seat", shape },
        { id: "pin", shape: { type: "sphere", radius: 0.25 } },
      ],
      repeats: [{
        parts: ["seat", "pin"], count: 3, spacing: 2,
        course: { type: "line", along: "x", align: "min" },
      }],
      fits: [
        { parts: ["seat", "pin"], contact, enabled: { operator: ">", left: half, right: threshold } },
        { parts: ["base", "pin"], contact },
        { parts: ["seat", "pin"], depth: 0.25 },
      ],
    });
    assert.deepEqual(issues.errors, []);
    const { scene } = assembleTestModel(input);
    const pair = (name: string, index: number) => ({ parts: [name, "pin-" + index], depth: 0.75 });
    assert.deepEqual(scene.fits, [
      ...(threshold === 0 ? [0, 1, 2].map((i) => pair("seat-" + i, i)) : []),
      ...[0, 1, 2].map((i) => pair("base", i)),
      { parts: ["seat-0", "seat-1", "seat-2", "pin-0", "pin-1", "pin-2"], depth: 0.25 },
    ]);
  }
});

test("a turned nozzle binds the meridian angle and resolution in the units of the tube fields", () => {
  const nozzle = (degrees: object, intervals: object) => ({ parts: [{
    id: "nozzle", shape: {
      type: "tube", segments: 8,
      stations: [
        { y: 0, outer: 0.04, ellipse: { degrees, intervals, widest: "start" } },
        { y: rise, outer: 0.02 },
      ],
    },
  }] });
  const degrees = { operator: "-", left: 90, right: 30 };
  const intervals = { operator: "*", left: 8, right: half };
  const { input, issues } = bind(nozzle(degrees, intervals));
  assert.deepEqual(issues.errors, []);
  const shape = input.parts[0]!.shape;
  assert.ok(shape.type === "tube");
  assert.deepEqual(shape.stations[0]!.ellipse, { degrees: 60, intervals: 4, widest: "start" });
  assert.equal(assembleTestModel(input).model.parts.length, 4);
  assert.equal(refusal(nozzle(rise, intervals)).at, "parts.0.shape.stations.0.ellipse.degrees");
  assert.equal(refusal(nozzle(degrees, rise)).at, "parts.0.shape.stations.0.ellipse.intervals");
});

test("a spring binds the winding and bar dimensions independently before model assembly", () => {
  const winding = { start: 0, radius: rise, turns: half, rise, taper: half, segmentsPerTurn: 8 };
  const spring: Part = {
    id: "spring",
    shape: {
      type: "path", points: [{ part: null }, { x: 0, y: 0.2, z: 0 }],
      radius: 0.01, round: true, helix: winding,
    },
  };
  const { input, issues } = bind({ parts: [spring] });
  assert.deepEqual(issues.errors, []);
  const model = assembleTestModel(input).model;
  assert.equal(model.parts.length, 5);
  for (const [i, { geometry, transform }] of model.parts.entries()) {
    assert.ok(geometry.type === "primitive" && geometry.shape.type === "capsule");
    assert.equal(geometry.shape.radius, 0.01 * Math.min(1, (5 + i) / 8));
    const chord = Math.hypot(0.4 * Math.sin(Math.PI / 8), 0.05);
    assert.ok(Math.abs(geometry.shape.height - (i === 4 ? 0.2 : chord)) < 1e-14);
    assert.ok(Math.abs(transform!.translation.y - Math.min(0.2, 0.05 * (i + 0.5))) < 1e-14);
  }
  for (const [field, value] of Object.entries({
    start: rise, radius: half, rise: half, turns: rise, taper: rise, segmentsPerTurn: rise,
  })) {
    const bad = { ...spring, shape: { ...spring.shape, helix: { ...winding, [field]: value } } };
    assert.equal(refusal({ parts: [bad] }).at, "parts.0.shape.helix." + field);
  }
});

test("bound travel keeps the distance word and a pitch expression after invalid steps", () => {
  const { input, issues } = bind({
    repeats: [
      ...[2, 3].map((count) => ({
        count,
        course: { type: "path", pieces: [{ radius: 0.5, turn: 360 }] },
        travels: { id: "loop" + count, by: { of: "motor" }, step: "distance", closed: true },
      })),
      ...["unknown", 0, NaN, Infinity, "distance", rise].map((step, index) => ({
        count: 2,
        course: { type: "path", pieces: [{ length: 3 }] },
        travels: { id: "run" + index, by: { of: "motor" }, step, closed: true },
      })),
    ],
  });
  const layout = placeModel(input, (): never => assert.fail("No part to place"), issues);
  const { ties } = modelJoints(layout.input, layout, [], issues);
  assert.deepEqual(issues.errors.map(({ kind, segments }) => [kind, segments]), [
    ["range", ["repeats", 0, "travels"]],
    ["range", ["repeats", 1, "travels"]],
    ["range", ["repeats", 2, "travels"]],
    ["range", ["repeats", 3, "travels"]],
    ["range", ["repeats", 4, "travels"]],
    ["range", ["repeats", 5, "travels"]],
  ]);
  assert.deepEqual(ties.filter((tie) => tie.type === "table").map(
    ({ rows }) => rows.map(({ leader }) => leader),
  ), [[0, 3, 6], [0, 3, 6], [0, 0.2, 0.4], [0, 0.2, 0.4]]);
});

function refusal(declared: object): { at: string; reason: string } {
  const { errors } = bind(declared).issues;
  assert.equal(errors.length, 1);
  return { at: errors[0]!.segments.join("."), reason: errors[0]!.reason };
}

const bar = (shape: object): { parts: Part[] } => ({
  parts: [{ id: "bar", shape: { type: "bar", length: 1, width: rise, depth: rise, ...shape } } as Part],
});

/**
 * 1. An expression takes its number where its unit is the field's own.
 * 2. A field whose name says nothing about its unit, such as `taper` or `gap`,
 *    is checked like a width.
 */
test("shares nearer misses and exact lookups while keeping each absent quantity's path", (): void => {
  for (const count of [2, 40])
    for (const exact of [false, true])
      for (const present of [false, true]) {
        const fields: Record<string, unknown> = {
          name: "row", draw: { family: "row" },
          parts: Array.from({ length: count }, (_, i) => ({
            id: "p" + i,
            shape: {
              type: "sphere",
              radius: {
                dimension: "rise",
                model: { type: "reference", target: "model", id: "size", ...(exact && { scope: [] }) },
              },
            },
          })),
        };
        const member = {
          id: "row",
          field: (name: string): unknown => Object.hasOwn(fields, name) ? { value: fields[name] } : undefined,
        } as unknown as Member;
        const calls: number[] = [];
        const context = {
          member(type: string, id: string, scope: readonly unknown[]) {
            assert.equal(type, "model");
            assert.equal(id, "size");
            calls.push(scope.length);
            return present && !scope.length ? member : undefined;
          },
        } as unknown as IAutoMovieCompilerQueryContext;
        const issues = new ModelIssues();
        const input = bindModel(context, member,
          [{ type: "model", id: "outside" }, { type: "part", id: "inside" }],
          DRAW, () => DRAW, issues);
        assert.deepEqual(calls, exact ? [0] : [3, 2, 1, 0]);
        assert.equal(input.parts.length, present ? count : 0);
        assert.deepEqual(issues.errors.map(({ segments }) => segments),
          present ? [] : Array.from({ length: count }, (_, i) => ["parts", i, "shape", "radius"]));
      }
});

test("checks an expression against the unit of its field's type", (): void => {
  const { input, issues } = bind(bar({ taper: half }));
  assert.deepEqual(issues.errors, []);
  assert.deepEqual(input.parts[0]!.shape, { type: "bar", length: 1, width: 0.2, depth: 0.2, taper: 0.5 });
  assert.deepEqual(refusal(bar({ taper: rise })),
    { at: "parts.0.shape.taper", reason: "Expected a ratio, but was given m" });
  assert.deepEqual(refusal(bar({ width: weight })),
    { at: "parts.0.shape.width", reason: "Expected m, but was given kg" });
  const gap = { parent: { part: null }, child: { part: "bar" }, clear: { parts: ["wall"], toward: { x: 1, y: 0, z: 0 }, gap: weight } };
  assert.equal(refusal({ connections: [gap] }).at, "connections.0.clear.gap");
});

test("selects occurrences by a measured comparison after choices and retains source indices", () => {
  const enabled = { operator: ">", left: rise, right: 0.1 } as const;
  const disabled = { operator: ">", left: rise, right: 0.2 } as const;
  const shape = { type: "sphere", radius: rise } as const;
  const fit = { parts: ["base", "cap"], depth: rise } as const;
  const { input, issues } = bind({
    parts: [
      { id: "base", shape },
      { id: "absent", enabled: disabled, shape: { type: "sphere", radius: weight } },
      { id: "cap", shape, enabled },
      { id: "hidden", shape, when: { axis: "style", option: "off" }, enabled: weight },
    ] satisfies Part[],
    fits: [{ ...fit, enabled: disabled }, { ...fit, enabled }],
    drawings: [{ part: "base", enabled: disabled, form: { type: "missing" } }],
  }, { style: "on" });
  assert.deepEqual(issues.errors, []);
  assert.deepEqual(input.partIndices, [0, 2]);
  assert.deepEqual(input.parts.map(({ id }) => id), ["base", "cap"]);
  assert.deepEqual(input.fits, [{ parts: ["base", "cap"], depth: 0.2 }]);
  assert.deepEqual(input.indices?.fits, [1]);
  assert.deepEqual(input.drawings, []);
  const bad = bind({
    parts: [weight, half, 1, 0].map((test, i) => ({ id: String(i), shape, enabled: test })),
  });
  assert.deepEqual(bad.input.partIndices, [2]);
  assert.deepEqual(bad.issues.errors.map(({ segments }) => segments),
    [["parts", 0, "enabled"], ["parts", 1, "enabled"]]);
});

test("a condition of one keeps its nodes like a list without conditions, and one of zero leaves them out", () => {
  const shape = { type: "box", width: rise, height: 1, depth: 1 };
  const unread = { ...shape, width: { dimension: "absent" } };
  const connection = (part: string) => ({ parent: { part: "base" }, child: { part } });
  // Three ways to state one and zero, and the parts that then stand.
  const conditions: readonly (readonly [one: unknown, zero: unknown])[] = [
    [1, 0],
    [{ operator: ">", left: rise, right: 0.1 }, { operator: ">", left: rise, right: 0.3 }],
    [{ operator: "*", left: 2, right: half }, { operator: "-", left: half, right: half }],
  ];
  for (const [one, zero] of conditions)
    for (const stands of [true, false, true]) {
      const enabled: unknown = stands ? one : zero;
      const given = bind({
        parts: [{ id: "base", shape }, { id: "side", enabled, shape: stands ? shape : unread }, { id: "cap", shape }],
        connections: [{ ...connection("side"), enabled }, connection("cap")],
        fits: [{ parts: ["base", "cap"] }, { parts: ["base", "side"], enabled, depth: stands ? rise : weight }],
      });
      const explicit = bind({
        parts: ["base", ...(stands ? ["side"] : []), "cap"].map((id) => ({ id, shape })),
        connections: [...(stands ? ["side"] : []), "cap"].map(connection),
        fits: [{ parts: ["base", "cap"] }, ...(stands ? [{ parts: ["base", "side"], depth: rise }] : [])],
      });
      assert.deepEqual(given.issues.errors, []);
      for (const field of ["parts", "connections", "fits"] as const)
        assert.deepEqual(given.input[field], explicit.input[field]);
    }
  // Any other number, and a length or a mass, is told at the condition, and its node is left out.
  const wrong = [half, 2, -1, rise, weight];
  const { input, issues } = bind({
    parts: [{ id: "base", shape }, ...wrong.map((enabled, i) => ({ id: `wrong${i}`, enabled, shape: unread }))],
  });
  assert.deepEqual(input.parts.map(({ id }) => id), ["base"]);
  assert.deepEqual(issues.errors.map(({ segments }) => segments), wrong.map((_, i) => ["parts", i + 1, "enabled"]));
});

/**
 * 1. A part with a list of choices stands where all of them are drawn, whatever the model.
 * 2. An axis the draw does not have is told at its place in the list.
 * 3. Two options of one axis are told, since the part never stands.
 */
test("asks for every choice of a list", (): void => {
  const mug = { size: "large", style: "camp" };
  const lamp = { shade: "cone", foot: "tripod" };
  const chosen = (models: Record<string, string>, when: unknown): number =>
    bind({ parts: [{ id: "x", shape: { type: "sphere", radius: 1 }, when }] }, models).input.parts.length;
  const cases: readonly (readonly [Record<string, string>, unknown, number])[] = [
    [mug, [{ axis: "size", option: "large" }, { axis: "style", option: "camp" }], 1],
    [mug, [{ axis: "size", option: "small" }, { axis: "style", option: "camp" }], 0],
    [mug, { axis: "style", option: "camp" }, 1],
    [lamp, [{ axis: "shade", option: "cone" }, { axis: "foot", option: "disc" }], 0],
    [lamp, [{ axis: "foot", option: "tripod" }, { axis: "shade", option: "cone" }], 1],
    [mug, { axis: "size", option: ["small", "large"] }, 1],
    [mug, { axis: "size", option: ["small", "medium"] }, 0],
  ];
  for (const [models, when, count] of cases) assert.equal(chosen(models, when), count);
  const told = (when: unknown): (readonly (string | number)[])[] =>
    bind({ parts: [{ id: "x", shape: { type: "sphere", radius: 1 }, when }] }, lamp).issues.errors.map(({ segments }) => segments);
  assert.deepEqual(told({ axis: "size", option: "large" }), [["parts", 0, "when", "axis"]]);
  assert.deepEqual(told([{ axis: "size", option: "large" }, { axis: "shade", option: "cone" }, { axis: "style", option: "camp" }]),
    [["parts", 0, "when", 0, "axis"], ["parts", 0, "when", 2, "axis"]]);
  assert.deepEqual(told([{ axis: "foot", option: "tripod" }, { axis: "foot", option: "disc" }]), [["parts", 0, "when", 1, "option"]]);
});

/**
 * 1. A direction may be any vector, so a rise in metres over a run of one is
 *    taken.
 * 2. A literal times a ratio may be a rate, so half of 180 degrees is an angle.
 * 3. The same product with a length is no angle.
 */
test("takes a direction of any length and a rate over a ratio", (): void => {
  const at = (angle: object): object => ({ sites: [{ id: "edge", at: {
    part: "bar", station: { at: 0.5, angle }, facing: { out: { x: 0, y: rise, z: 1 } } } }] });
  const { input, issues } = bind(at({ operator: "*", left: 180, right: half }));
  assert.deepEqual(issues.errors, []);
  assert.deepEqual(input.sites[0]!.at,
    { part: "bar", station: { at: 0.5, angle: 90 }, facing: { out: { x: 0, y: 0.2, z: 1 } } });
  assert.deepEqual(refusal(at({ operator: "*", left: 180, right: rise })),
    { at: "sites.0.at.station.angle", reason: "Expected degrees, but was given m" });
});

/**
 * 1. The element of a pattern is read by the table of shapes, and its rule by its
 *    own.
 * 2. Both refuse a wrong unit at its place.
 */
test("reads the element and the rule of a pattern", (): void => {
  const pattern = (width: object, step: object): object => ({ parts: [{ id: "wall", shape: {
    type: "pattern", element: { type: "box", width, height: 0.1, depth: 0.1 },
    rule: { type: "lattice", step: { x: step, y: 0, z: 0 }, row: { x: 0, y: 0.1, z: 0 },
      shifts: [0, half], fill: { columns: 4, rows: 2 } } } }] });
  const { input, issues } = bind(pattern(rise, rise));
  assert.deepEqual(issues.errors, []);
  assert.deepEqual(input.parts[0]!.shape, {
    type: "pattern", element: { type: "box", width: 0.2, height: 0.1, depth: 0.1 },
    rule: { type: "lattice", step: { x: 0.2, y: 0, z: 0 }, row: { x: 0, y: 0.1, z: 0 },
      shifts: [0, 0.5], fill: { columns: 4, rows: 2 } } });
  assert.equal(refusal(pattern(weight, rise)).at, "parts.0.shape.element.width");
  assert.equal(refusal(pattern(rise, weight)).at, "parts.0.shape.rule.step.x");
});

/** Drawings of `count` parts that all hold one form. */
const drawn = (count: number, form: object): object =>
  ({ drawings: Array.from({ length: count }, (_, i) => ({ part: `p${i}`, form })) });

test("a finish selects bodies before resolving their dimensions and only changes the drawing", () => {
  const block = { type: "block", edge: 0.01 };
  const parts = [{ id: "p0", shape: { type: "box", width: 0.4, height: 0.4, depth: 0.4 } }];
  const finish = (enabled: object | number) => ({
    type: "finish", bodies: [
      { enabled, form: { type: "finish", bodies: [{ form: block, size: { x: { dimension: "missing" } } }] } },
      { enabled: { operator: ">", left: half, right: 0 }, form: block },
    ],
  });
  const chosen = bind({ parts, ...drawn(1, finish({ operator: ">", left: half, right: 1 })) });
  assert.deepEqual(chosen.issues.errors, []);
  assert.deepEqual(chosen.input.drawings![0]!.form, { type: "finish", bodies: [{ enabled: 1, form: block }] });
  const before = assembleTestModel(bind({ parts }).input);
  const after = assembleTestModel(chosen.input);
  assert.deepEqual(after.model.parts.map(({ id }) => id), ["p0"]);
  assert.notDeepEqual(after.model.parts[0]!.geometry, before.model.parts[0]!.geometry);
  assert.deepEqual(after.solids, before.solids);
  assert.deepEqual(after.moments, before.moments);
  assert.equal(refusal(drawn(1, finish(2))).at, "drawings.0.form.bodies.0.enabled");
  assert.equal(refusal(drawn(1, finish(rise))).at, "drawings.0.form.bodies.0.enabled");
});

test("grid lengths, contact axes, profile cuts and loft order keys bind in their own units", () => {
  const table = (unit: object | number) => ({ sections: [{ at: unit, enabled: 1 }, { at: 1 }] });
  const grid = (pitch: object) => ({ parts: [{ id: "plate", shape: {
    type: "extrusion", depth: rise, outer: [],
    holeGrid: { pitch, center: { x: rise, y: 0 }, rings: { operator: "*", left: half, right: 4 },
      radius: 0.025, segments: 8 },
  } }] });
  const bound = bind(grid(rise));
  assert.deepEqual(bound.issues.errors, []);
  const shape = bound.input.parts[0]!.shape;
  assert.ok(shape.type === "extrusion");
  assert.deepEqual(shape.holeGrid, {
    pitch: 0.2, center: { x: 0.2, y: 0 }, rings: 2, radius: 0.025, segments: 8,
  });
  assert.equal(refusal(grid(half)).at, "parts.0.shape.holeGrid.pitch");
  const fit = (y: object) => ({ fits: [{ parts: ["a", "b"], contact: { x: 0, y, z: 0 } }] });
  assert.deepEqual(bind(fit(half)).input.fits![0]!.contact, { x: 0, y: 0.5, z: 0 });
  assert.equal(refusal(fit(rise)).at, "fits.0.contact.y");
  const turned = (cut: object | number, radius: object | number) => ({
    type: "revolve", closed: true, profile: [
      { span: [0, cut], samples: [[0, 1], [1, cut]], length: radius, radii: [radius, radius] },
      { x: 0.1, y: radius }, { x: 0.1, y: 0 },
    ],
  });
  const result = bind(drawn(1, turned(half, rise)));
  assert.deepEqual(result.issues.errors, []);
  assert.deepEqual(result.input.drawings![0]!.form, turned(0.5, 0.2));
  const loft = (unit: object) => ({ parts: [{ id: "body", shape: { type: "loft", outer: [], order: table(unit) } }] });
  const ordered = bind(loft(half)).input.parts[0]!.shape;
  assert.ok(ordered.type === "loft");
  assert.deepEqual(ordered.order, table(0.5));
  assert.equal(refusal(loft(rise)).at, "parts.0.shape.order.sections.0.at");
});

test("binds dimensions inside an elliptic sweep spine and section axes", () => {
  const form = (radius: number | typeof rise, direction: number | typeof half) => ({
    type: "sweep",
    sweep: {
      spine: {
        normal: { x: 0, y: 0, z: 1 },
        points: [{ center: { x: 0, y: 0 }, radii: { x: radius, y: 1 }, from: 0, to: 90 }],
      },
      stations: [{
        at: 0,
        section: { type: "polygon", points: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }] },
        rotation: { axes: [{ x: 0, y: 0, z: direction }, { x: 1, y: 0, z: 0 }] },
      }],
    },
  });
  const { input, issues } = bind(drawn(1, form(rise, half)));
  assert.deepEqual(issues.errors, []);
  assert.deepEqual(input.drawings, [{ part: "p0", form: form(0.2, 0.5) }]);
});

test("evaluates a form that many drawings share once, whatever their number", (): void => {
  const [few, many] = [2, 40].map((count): number => {
    let reads: number = 0;
    const { input, issues } = bind(drawn(count, {
      type: "bevel",
      get width(): object {
        ++reads;
        return rise;
      },
      height: 3, depth: 0.2, inset: 0.02,
    }));
    assert.deepEqual(issues.errors, []);
    assert.deepEqual(input.drawings, Array.from({ length: count }, (_, i) =>
      ({ part: `p${i}`, form: { type: "bevel", width: 0.2, height: 3, depth: 0.2, inset: 0.02 } })));
    return reads;
  });
  assert.equal(many, few);
});

/**
 * 1. Drawings that share a form stay their own and hold one evaluated form.
 * 2. The form's fault is told at each drawing.
 * 3. One value under two fields is read by the table of each.
 * 4. Two equal elements of a list stay two, since a finding is placed by its element.
 */
test("keeps at every place what a shared value is there", (): void => {
  const { drawings } = bind(drawn(3, { type: "bevel", width: rise, height: 3, depth: 0.2, inset: 0.02 })).input;
  assert.equal(new Set(drawings).size, 3);
  assert.equal(new Set(drawings!.map(({ form }) => form)).size, 1);
  const faulty = { type: "bevel", width: 2, height: 3, depth: 0.2, inset: weight };
  assert.deepEqual(bind(drawn(2, faulty)).issues.errors.map(({ segments }) => segments.join(".")),
    ["drawings.0.form.inset", "drawings.1.form.inset"]);
  // A direction takes a ratio and an offset takes metres.
  const along = { x: half, y: 0, z: 0 };
  assert.deepEqual(refusal({ sites: [{ id: "edge", at: { part: "bar", facing: { out: along }, offset: along } }] }),
    { at: "sites.0.at.offset.x", reason: "Expected m, but was given a ratio" });
  const coupling = { id: "pair" };
  const [first, second] = bind({ rig: { couplings: [coupling, coupling] } }).input.rig!.couplings!;
  assert.notEqual(first, second);
});

/**
 * 1. A field no table names is refused at its own place.
 * 2. A shape no table names is refused.
 * 3. A nested declaration is handed on untouched, with its own expressions.
 */
test("refuses what no declaration has and leaves a nested one whole", (): void => {
  assert.deepEqual(refusal(bar({ bore: 0.1 })),
    { at: "parts.0.shape.bore", reason: "The declaration has no field bore." });
  assert.equal(refusal({ parts: [{ id: "x", shape: { type: "blob", radius: 1 } }] }).at, "parts.0.shape");
  const model = { type: "model", id: "inner", parts: [{ id: "a", shape: { type: "sphere", radius: weight } }] };
  const { input, issues } = bind({ parts: [{ id: "x", shape: { type: "assembly", model } }] });
  assert.deepEqual(issues.errors, []);
  const { shape } = input.parts[0]!;
  assert.ok(shape.type === "assembly");
  assert.equal(shape.model, model);
});
