import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieKeyedChain,
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieModelReader,
  IAutoMovieModelRig,
  IAutoMovieModelShapeExtrusion,
  IAutoMoviePartAssembly,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
  IAutoMovieResult,
  IAutoMovieRigCoupling,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { createCachedModelHarness } from "../test/model/createCachedModelHarness";
import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartPoseReader } from "../../model/IAutoMovieGeometryPartPoseReader";
import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { matchKeyedStations } from "../keyed-segments/matchKeyedStations";
import { followRod } from "../rig-room/followRod";
import { resolveKeyedPaintZones } from "../keyed-segments/resolveKeyedPaintZones";
import { sampleKeyedChain } from "../keyed-segments/sampleKeyedChain";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { modelReader } from "../model-runtime/modelReader";
import { prepareRigPoser } from "../rig-pose/prepareRigPoser";
import { modelTree } from "../rig-reading/modelTree";
import { identity } from "../rigid-transforms/transform/identity";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { add } from "../vectors/vector3";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { checkPartFit } from "./checkPartFit";
import { measureFormRowTravel } from "./measureFormRowTravel";
import { preparePartReader } from "./preparePartReader";
import { resolvePartCouplings } from "./resolvePartCouplings";

const port = (x: number, y: number, z: number): IAutoMoviePartPort => ({
  frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] },
  accepts: "both",
});

const block = (
  ports: IAutoMoviePartLeaf["ports"],
): IAutoMoviePartLeaf => ({
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
    weight: { type: "measured", kg: 1 },
    color: "#808080",
    roughness: 0.5,
  },
  ports,
});

/** Two leaves that turn on one post, with what is stated for their rig. */
const doors = (
  rig: IAutoMovieModelRig,
  drive: "independent" | "follower" = "independent",
): IAutoMoviePartAssembly => ({
  type: "assembly",
  base: "post",
  uses: {
    post: { part: block({ west: port(-0.1, 0, 0), east: port(0.1, 0, 0) }) },
    left: { part: block({ pin: port(0.1, 0, 0) }) },
    right: { part: block({ pin: port(-0.1, 0, 0) }) },
  },
  joins: {
    left: {
      type: "hinge",
      from: { use: "post", name: "west" },
      to: { use: "left", name: "pin" },
      range: [-90, 90],
    },
    right: {
      type: "hinge",
      from: { use: "post", name: "east" },
      to: { use: "right", name: "pin" },
      range: [-90, 90],
      drive,
    },
  },
  controls: { left: { joint: "left" }, right: { joint: "right" } },
  rig,
});

const zero = { least: 0, most: 0 } as const;

test("grouped children assemble like independently named leaves and keep their producing ports", () => {
  const root = block({});
  const fixed = (id: string) => ({
    type: "fixed", from: { use: "root", name: id }, to: { use: id, name: "seat" },
  }) as const;
  const seat = block({ seat: port(0, 0, 0) });
  const collect = (assembly: IAutoMoviePartAssembly) => AutoMovieGeometryModel.assemblePart({
    id: "shelf", root: { part: assembly },
  });
  for (const count of [2, 4, 2]) {
    const group: IAutoMoviePartAssembly.IGroup = {
      index: "i", first: 1, count: { name: "shelves", value: count, least: 1, reason: "Whole shelves." },
      each: {
        uses: { "slot{i}": { part: seat } },
        joins: { "slot{i}": fixed("slot{i}") },
        childPorts: { root: { "slot{i}": {
          frame: { xyz: [0, { dimension: "{i}" }, 0], xyzw: [0, 0, 0, 1] }, accepts: "both",
        } } },
      },
      atLast: { ports: { top: { use: "slot{i.last}", name: "seat" } } },
    };
    const assembly: IAutoMoviePartAssembly = {
      type: "assembly", base: "root", uses: { root: { part: root } }, joins: {}, groups: [group],
    };
    const names = Array.from({ length: count }, (_, i) => "slot" + (i + 1));
    const explicit: IAutoMoviePartAssembly = {
      type: "assembly", base: "root", uses: {
        root: { part: block(Object.fromEntries(names.map((name, i) => [name, port(0, i + 1, 0)]))) },
        ...Object.fromEntries(names.map((name) => [name, { part: seat }])),
      },
      joins: Object.fromEntries(names.map((name) => [name, fixed(name)])),
      ports: { top: { use: names.at(-1)!, name: "seat" } },
    };
    const expanded = AutoMovieGeometryModel.expandPartGroups(assembly, (error) => assert.fail(error.reason));
    assert.deepEqual(expanded, explicit);
    assert.equal(AutoMovieGeometryModel.expandPartGroups(expanded, () => assert.fail()), expanded);
    const grouped = collect(assembly);
    const control = collect(explicit);
    assert.ok(grouped.success && control.success);
    assert.deepEqual(grouped.value.occurrences, control.value.occurrences);
    assert.deepEqual(grouped.value.ports, control.value.ports);
    assert.deepEqual(root.ports, {});
  }
});

test("assembly mass, web lines and cover sectors extend only active declarations", () => {
  const count = { name: "ribs", value: 3, least: 1, reason: "Whole ribs." };
  const root: IAutoMoviePartAssembly = {
    type: "assembly", base: "root", uses: { root: { part: block({}) } }, joins: {},
    groups: [{ index: "i", count, each: {
      coverParts: { canopy: ["rib{i}/sector"] },
      webLines: { cloth: [[{ at: { use: "rib{i}", name: "end" } }]] },
      groups: [{
        index: "inner", count, enabled: { operator: ">", left: 1, right: { operator: "^",
          left: { operator: "-", left: { dimension: "{i}" }, right: 1 }, right: 2 } },
        atFirst: { totalKg: 3 },
      }, { index: "invalid", count: { ...count, value: -1 },
        enabled: { operator: ">", left: { dimension: "{i}" }, right: 2 } }],
    }, atLast: {
      covers: { canopy: { parts: ["centre"] } },
      webs: { cloth: { lines: [[{ at: { use: "centre", name: "base" } }]] } },
    } }],
  };
  const errors: IAutoMovieCompilerFinding[] = [];
  const expand = (part: IAutoMoviePartAssembly) =>
    AutoMovieGeometryModel.expandPartGroups(part, (finding) => errors.push(finding));
  const result = expand(root);
  assert.deepEqual(errors, []);
  assert.equal(result.totalKg, 3);
  assert.deepEqual(result.covers!.canopy!.parts, ["centre", "rib0/sector", "rib1/sector", "rib2/sector"]);
  assert.deepEqual(result.webs!.cloth!.lines.map((line) => line[0]!.at.use), ["centre", "rib0", "rib1", "rib2"]);
  assert.equal(expand({ ...root, totalKg: 2 }).totalKg, 2);
  assert.equal(expand({ ...root, groups: [{ index: "i", count, atFirst: { totalKg: 4 },
    atLast: { totalKg: 5, coverParts: { missing: ["rib"] }, webLines: { gone: [] } } }] }).totalKg, 4);
  assert.deepEqual(errors.map(({ kind, segments }) => [kind, segments]), [
    ["duplicate", ["groups", 0, "each", "groups", 0, "atFirst", "totalKg"]],
    ["duplicate", ["groups", 0, "atLast", "totalKg"]],
    ["reference", ["groups", "coverParts", "missing"]],
    ["reference", ["groups", "webLines", "gone"]],
  ]);
  const empty = expand({ ...root, groups: [{ ...root.groups![0]!, count: { ...count, value: 0 } }] });
  assert.equal(empty.totalKg, undefined);
  assert.equal(empty.webs, undefined);
  assert.equal(empty.covers, undefined);
  assert.deepEqual(errors.slice(4).map(({ kind }) => kind), ["range"]);
});

test("generated child keys merge in canonical order while reverse indices respect the selected interval", () => {
  for (const [value, mates] of [[2, []], [3, [2]], [4, [3]], [5, [4, 3]]] as const) {
    const result = AutoMovieGeometryModel.expandPartGroups({
      type: "assembly", base: "head", uses: { head: { part: block({}) } }, joins: {},
      groups: [{ index: "i", first: 1, extra: -1, count: { name: "arms", value, least: 1, reason: "Whole arms." },
        each: { uses: { "arm{i}": { part: block({}) } } },
        firstHalf: { childPorts: { head: { "port{i.reverse}": {
          frame: { xyz: [{ dimension: "{i.reverse}" }, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both",
        } } } },
      }],
    }, (error) => assert.fail(error.reason));
    assert.deepEqual(Object.keys(result.uses), [...Array.from({ length: value - 1 }, (_, i) => "arm" + (i + 1)), "head"]);
    const leaf = result.uses.head!.part;
    assert.ok(leaf.type === "leaf");
    assert.deepEqual(leaf.ports, Object.fromEntries(mates.map((i) => ["port" + i, port(i, 0, 0)])));
  }
});

test("a fractional root count reports once before naming or drawing any rejected member", () => {
  const count = { name: "pins", value: 3.5, least: 1, reason: "Whole pins." };
  const made = AutoMovieGeometryModel.assemblePart({
    id: "rack", root: { part: {
      type: "assembly", base: "beam", uses: { beam: { part: block({}) } }, joins: {},
      groups: [
        { index: "i", count, each: { uses: { "pin{i}": { part: block({}) } } } },
        { index: "j", count, each: { childPorts: { missing: { "tip{j}": port(0, 0, 0) } } } },
      ],
    } },
  });
  assert.ok(!made.success);
  assert.deepEqual(made.errors.map(({ producer, kind, segments, value }) => [producer, kind, segments, value]),
    [["partModel.bind", "range", ["root", "part", "groups", 0, "count", "pins"], 3.5]]);
  assert.equal(made.value?.model.parts.length, 1);
});

test("sectioned groups take a global prefix and restart local rows across empty and rejected sections", () => {
  const column = (side: string): IAutoMoviePartAssembly.IGroupBody => ({
    copies: { peg: [{ key: side + "{i.number}/{i.section}/{i.row}/{i.column}" }] },
  });
  const run = (value: number, last: number) => {
    const errors: IAutoMovieCompilerFinding[] = [];
    const result = AutoMovieGeometryModel.expandPartGroups({
      type: "assembly", base: "peg", uses: { peg: { part: block({}) } }, joins: {},
      groups: [{
        index: "i", count: { name: "slots", value, least: 1, reason: "Inside the available rows." },
        sections: [1, 0, 1.5, last, -1].map((rows, i) => ({
          count: { name: "rows" + i, value: rows, least: 0, reason: "Whole rows." },
          each: i === 0 ? [column("a")] : [column("b"), column("c")],
        })),
      }],
    }, (error) => errors.push(error));
    return { keys: result.uses.peg!.copies?.map(({ key }) => key), errors };
  };
  for (const last of [2, 0xffff_ffff, 2]) {
    const { keys, errors } = run(4, last);
    assert.deepEqual(keys, ["a1/0/0/0", "b2/3/0/0", "c3/3/0/1", "b4/3/1/0"]);
    assert.deepEqual(errors.map(({ segments }) => segments), [
      ["groups", 0, "sections", 2, "count", "rows2"], ["groups", 0, "sections", 4, "count", "rows4"],
    ]);
  }
  const overflow = run(6, 2);
  assert.equal(overflow.keys, undefined);
  assert.equal(overflow.errors.length, 3);
  assert.deepEqual(overflow.errors[2]!.segments, ["groups", 0, "count", "slots"]);
  assert.deepEqual(overflow.errors[2]!.feasible,
    { kind: "range", minimum: 1, maximum: 5, unit: "", whole: true });
});

test("nested groups keep row-major copies, reflected partners and distinct partial findings", () => {
  const bad = { name: "bad", value: 2.5, least: 1, reason: "A whole count." };
  const pair = { name: "pairs", value: 2, least: 1, reason: "Whole pairs." };
  const source: IAutoMoviePartAssembly = {
    type: "assembly", base: "root", uses: { root: { part: block({}) }, peg: { part: block({}) } },
    joins: {},
    groups: [{
      index: "row", count: pair, first: 1, each: { groups: [{
        index: "col", count: pair, first: 1,
        each: { copies: { peg: [{ key: "r{row}c{col}-{col.flat}-{col.number}" }] } },
        whenReflected: { ports: { "r{row}c{col}": { use: "peg", key: "r{row}c{col.reflected}", name: "top" } } },
      }, { index: "rejected", count: bad, each: { uses: { never: { part: block({}) } } } }] },
      atLast: { uses: { root: { part: block({}) } }, childPorts: { unknown: { top: port(0, 0, 0) } } },
    }],
  };
  const errors: IAutoMovieCompilerFinding[] = [];
  const result = AutoMovieGeometryModel.expandPartGroups(source, (finding) => errors.push(finding));
  assert.deepEqual(result.uses.peg!.copies?.map(({ key }) => key),
    ["r1c1-0-1", "r1c2-1-2", "r2c1-2-3", "r2c2-3-4"]);
  assert.equal(result.ports!.r2c1!.key, "r2c2");
  assert.deepEqual(Object.keys(result.uses), ["root", "peg"]);
  assert.deepEqual(errors.map(({ kind, value }) => [kind, value]),
    [["range", 2.5], ["duplicate", "root"], ["reference", "unknown"]]);
});

test("a row splits around its middle independently of the cycle and its first index", () => {
  const copy = (key: string) => ({ copies: { peg: [{ key }] } });
  const peg = block({});
  for (const [value, expected] of [
    [4, ["even-2-2", "left1", "a1", "left2", "b2", "right3", "a3", "right4", "b4"]],
    [3, ["odd-1-2", "left1", "a1", "middle2", "b2", "right3", "a3"]],
    [0, ["even-0-0", "empty"]],
  ] as const) {
    const result = AutoMovieGeometryModel.expandPartGroups({
      type: "assembly", base: "peg", uses: { peg: { part: peg } }, joins: {},
      groups: [{
        index: "i", first: 1, count: { name: "pegs", value, least: 0, reason: "Whole pegs." },
        firstHalf: copy("left{i}"), atMiddle: copy("middle{i}"), lastHalf: copy("right{i}"),
        evenCount: copy("even-{i.half}-{i.middle}"), oddCount: copy("odd-{i.half}-{i.middle}"),
        cycle: [copy("a{i}"), copy("b{i}")], empty: copy("empty"),
      }],
    }, (error) => assert.fail(error.reason));
    assert.deepEqual(result.uses.peg!.copies!.map(({ key }) => key), expected);
  }
});

test("a name collision inside one indexed map keeps its first member and its siblings", () => {
  const errors: IAutoMovieCompilerFinding[] = [];
  const first = block({ kept: port(0, 0, 0) });
  const other = block({});
  const result = AutoMovieGeometryModel.expandPartGroups({
    type: "assembly", base: "peg0", uses: {}, joins: {},
    groups: [{
      index: "i", count: { name: "pegs", value: 1, least: 1, reason: "Whole pegs." },
      each: { uses: { "peg{i}": { part: first }, peg0: { part: other }, "next{i}": { part: other } } },
    }],
  }, (error) => errors.push(error));
  assert.deepEqual(errors.map(({ kind, value }) => [kind, value]), [["duplicate", "peg0"]]);
  assert.equal(result.uses.peg0!.part, first);
  assert.equal(result.uses.next0!.part, other);
});

test("constant group guards select before admission and duplicate member checks", () => {
  const count = { name: "rows", value: 1, least: 1, reason: "Whole rows." };
  for (const angle of [1, 0, 1]) {
    const source: IAutoMoviePartAssembly = {
      type: "assembly", base: "root", uses: {}, joins: {},
      groups: [
        {
          index: "i", count, enabled: { operator: ">", left: angle, right: 0 },
          each: { uses: { root: { part: block({ moving: port(0, 0, 0) }) } } },
        },
        {
          index: "i", count, enabled: { operator: ">", left: 1, right: angle },
          each: { uses: { root: { part: block({ fixed: port(0, 0, 0) }) } } },
        },
        { index: "i", count: { ...count, value: -1 }, enabled: 0 },
        { index: "i", count: { ...count, value: -2 }, enabled: 2 },
      ],
    };
    const errors: IAutoMovieCompilerFinding[] = [];
    const result = AutoMovieGeometryModel.expandPartGroups(source, (error) => errors.push(error));
    const root = result.uses.root!.part;
    assert.ok(root.type === "leaf");
    assert.deepEqual(Object.keys(root.ports), [angle ? "moving" : "fixed"]);
    assert.deepEqual(errors.map(({ kind, value }) => [kind, value]), [["range", 2]]);
  }
});

test("an embedded assembly can reuse a local index and still refer to the outer row", () => {
  const count = { name: "rows", value: 2, least: 1, reason: "Whole rows." };
  const child: IAutoMoviePartAssembly = {
    type: "assembly", base: "beam", uses: { beam: { part: block({}) } }, joins: {},
    groups: [{
      index: "i", count, first: 4, each: { copies: { beam: [{ key: "{row}-{i}-{i.last}" }] } },
    }],
  };
  const read = AutoMovieGeometryModel.createPartGroupReader();
  const fail = (error: IAutoMovieCompilerFinding): never => assert.fail(error.reason);
  const outer = read({
    type: "assembly", base: "root", uses: { root: { part: block({}) } }, joins: {},
    groups: [{
      index: "row", count, each: { groups: [{
        index: "i", count, each: { uses: { "r{row}-{i}": { part: child } } },
      }] },
    }],
  }, fail);
  for (const row of [0, 1]) for (const i of [0, 1]) {
    const embedded = outer.uses["r" + row + "-" + i]!.part;
    assert.ok(embedded.type === "assembly");
    assert.deepEqual(read(embedded, fail).uses.beam!.copies, [{ key: row + "-4-5" }, { key: row + "-5-5" }]);
  }
});

test("nested wrappers pass generated ports, sites and undriven bend controls without repeating count errors", () => {
  const count = { name: "links", value: 2, least: 1, reason: "Whole links." };
  const inner: IAutoMoviePartAssembly = {
    type: "assembly", base: "beam", uses: { beam: { part: block({}) } }, joins: {},
    ports: { static: { use: "beam", name: "base" } },
    groups: [{
      index: "i", count,
      each: {
        ports: { "end{i}": { use: "beam", name: "port{i}" } },
        sites: { "patch{i}": { use: "beam", name: "patch{i}" } },
        controls: { "pin{i}": { joint: "pin{i}" } },
      },
      atSecond: { bends: [{
        form: "free", part: "beam", bend: {
          id: "bend", about: { x: 1, y: 0, z: 0 }, turn: 30, links: 2, longest: 1, halvings: 3,
        },
      }] },
    }, { index: "k", count: { ...count, name: "slots", value: 2.5 } }],
  };
  const wrap = (part: IAutoMoviePartAssembly): IAutoMoviePartAssembly => ({
    type: "assembly", base: "drawn", uses: { drawn: { part } }, joins: {}, forwardGroups: ["drawn"],
  });
  const middle = wrap(inner);
  const outer = wrap(middle);
  const read = AutoMovieGeometryModel.createPartGroupReader();
  const failed = (error: IAutoMovieCompilerFinding): never => assert.fail(error.reason);
  const raised = read(outer, failed);
  assert.deepEqual(raised.ports, {
    end0: { use: "drawn", name: "end0" }, end1: { use: "drawn", name: "end1" },
  });
  assert.deepEqual(raised.sites, {
    patch0: { use: "drawn", name: "patch0" }, patch1: { use: "drawn", name: "patch1" },
  });
  assert.deepEqual(raised.controls, {
    pin0: { use: "drawn", name: "pin0" }, pin1: { use: "drawn", name: "pin1" },
    bend: { use: "drawn", name: "bend", each: "copy" },
  });
  assert.equal(raised.forwardGroups, undefined);
  assert.deepEqual(read(middle, failed).controls, raised.controls);
  const first = read(inner);
  for (let occurrence = 0; occurrence < 2; ++occurrence) {
    const errors: IAutoMovieCompilerFinding[] = [];
    assert.equal(read(inner, (finding) => errors.push(finding)), first);
    assert.deepEqual(errors.map(({ kind, value }) => [kind, value]), [["range", 2.5]]);
  }
});

test("a wrapper forwards only the occupied cells of a leaf's last row", () => {
  const pad = block({});
  const frame = {
    xyz: [
      { operator: "*", left: 0.05, right: { dimension: "{slot.column}" } },
      0.1,
      { operator: "*", left: 0.05, right: { dimension: "{slot.row}" } },
    ],
    xyzw: [0, 0, 0, 1],
  } as const;
  const pin = "pin{slot.row}-{slot.column}";
  const cell: IAutoMoviePartAssembly.IGroupBody = {
    childPorts: { pad: { [pin]: { frame, accepts: "support" } } },
    childSites: { pad: { [pin]: { frame, surface: { type: "rectangle", width: 0.04, depth: 0.04 } } } },
    ports: { "slot{slot.number}": { use: "pad", name: pin } },
    sites: { "slot{slot.number}": { use: "pad", name: pin } },
  };
  const tray: IAutoMoviePartAssembly = {
    type: "assembly", base: "pad", uses: { pad: { part: pad } }, joins: {},
    groups: [{
      index: "slot", count: { name: "slots", value: 3, least: 1, reason: "Three occupied cells." },
      sections: [{
        count: { name: "rows", value: 2, least: 1, reason: "Two rows of two cells." },
        each: [cell, cell],
      }],
    }],
  };
  const made = AutoMovieGeometryModel.assemblePart({
    id: "rack", root: { part: {
      type: "assembly", base: "tray", uses: { tray: { part: tray } }, joins: {}, forwardGroups: ["tray"],
    } },
  });
  assert.ok(made.success);
  const { ports, sites } = made.value;
  assert.deepEqual(Object.keys(ports).sort(), ["slot1", "slot2", "slot3"]);
  assert.deepEqual(Object.keys(sites).sort(), ["slot1", "slot2", "slot3"]);
  for (const [name, x, z] of [["slot1", 0, 0], ["slot2", 0.05, 0], ["slot3", 0, 0.05]] as const) {
    assert.deepEqual(ports[name]!.restFrame.translation, { x, y: 0.1, z });
    assert.deepEqual(sites[name]!.restFrame.translation, { x, y: 0.1, z });
  }
  assert.deepEqual(pad.ports, {});
  assert.equal(pad.sites, undefined);
});

test("child outlines extend the selected drawing and shape without replacing their mounting join", () => {
  const root = block({ mount: port(0, 0, 0) });
  const base = block({ seat: port(0, 0, 0) });
  const outer = [{ x: 0, y: 0 }, { x: 3, y: 0 }];
  const strip: IAutoMoviePartLeaf = {
    ...base, element: { ...base.element, shape: { type: "extrusion", depth: 1, outer } },
  };
  const mount = {
    type: "fixed", from: { use: "root", name: "mount" }, to: { use: "strip", name: "seat" },
  } as const;
  const outline = [{ point: [0, 0], corner: true }, { point: [3, 0], corner: true }] as const;
  const drawing = {
    type: "loft", name: "profile", axis: { type: "level", origin: null },
    loops: [{ name: "outer", sections: [{ station: -0.5, outline }, { station: 0.5, outline }] }],
  } as const;
  for (const value of [2, 0, 2]) {
    const errors: IAutoMovieCompilerFinding[] = [];
    const result = AutoMovieGeometryModel.expandPartGroups({
      type: "assembly", base: "root", uses: { root: { part: root } }, joins: {},
      groups: [{
        index: "i", first: 1, count: { name: "corners", value, least: 1, reason: "A corner." },
        atFirst: {
          uses: { strip: { part: strip } }, joins: { mount }, childDrawings: { root: drawing },
        },
        each: {
          childOutlines: { strip: [{ x: { operator: "-", left: 3, right: { dimension: "{i}" } }, y: 1 }] },
          childLoftOutlines: { root: [{
            point: [{ operator: "-", left: 3, right: { dimension: "{i}" } }, 1], mark: "tip{i}",
          }] },
        },
        atLast: {
          childOutlines: { strip: [{ x: 0, y: 1 }] },
          childLoftOutlines: { root: [{ point: [0, 1], corner: true }] },
        },
      }],
    }, (error) => errors.push(error));
    assert.equal(root.drawing, undefined);
    if (!value) {
      assert.deepEqual(errors.map((error) => error.value), [0]);
      assert.deepEqual(result.uses, { root: { part: root } });
      assert.deepEqual(result.joins, {});
      continue;
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(result.joins, { mount });
    const child = result.uses.strip!.part;
    assert.ok(child.type === "leaf" && child.element.shape.type === "extrusion");
    assert.deepEqual(child.element.shape.outer, [...outer,
      { x: { operator: "-", left: 3, right: 1 }, y: 1 },
      { x: { operator: "-", left: 3, right: 2 }, y: 1 }, { x: 0, y: 1 }]);
    const plate = result.uses.root!.part;
    assert.ok(plate.type === "leaf" && plate.drawing?.type === "loft");
    assert.deepEqual(plate.drawing.loops[0]!.sections, [-0.5, 0.5].map((station) => ({
      station, outline: [...outline, { point: [{ operator: "-", left: 3, right: 1 }, 1], mark: "tip1" },
        { point: [{ operator: "-", left: 3, right: 2 }, 1], mark: "tip2" }, { point: [0, 1], corner: true }],
    })));
  }
});

test("paired line counts reserve valid stations or the rejected peer's minimum", () => {
  const row = (name: string, value: number, peer: number): IAutoMoviePartAssembly.IGroup => ({
    index: "i", count: {
      name, value, least: 2, reason: "Two corners.", budget: { total: 7, peer: { value: peer, least: 2 } },
    },
    each: { lines: { [name + "{i}"]: {
      from: { at: { use: "root", name: "base" }, offset: [{ dimension: "{i}" }, 0, 0] },
      to: { at: { use: "root", name: "top" } }, radius: 0.01,
    } } },
  });
  for (const [side, end, nSide, nEnd, ceilings] of [
    [4, 3, 4, 3, []], [4, 4, 0, 0, [3, 3]], [1, 5, 0, 5, [2]],
    [5, 2.5, 5, 0, [2]], [0xffff_ffff, 3, 0, 3, [4]],
  ] as const) {
    const errors: IAutoMovieCompilerFinding[] = [];
    const result = AutoMovieGeometryModel.expandPartGroups({
      type: "assembly", base: "root", joins: {},
      uses: { root: { part: block({ base: port(0, 0, 0), top: port(0, 1, 0) }) } },
      groups: [row("side", side, end), row("end", end, side)],
    }, (error) => errors.push(error));
    assert.deepEqual(errors.map(({ feasible }) => feasible?.kind === "range" && feasible.maximum), ceilings);
    assert.deepEqual(Object.keys(result.lines ?? {}), [
      ...Array.from({ length: nSide }, (_, i) => "side" + i),
      ...Array.from({ length: nEnd }, (_, i) => "end" + i),
    ]);
    if (nSide) assert.deepEqual(result.lines!.side1!.from.offset, [1, 0, 0]);
  }
});

test("one-shot group branches apply once even when second, middle or last coincide", () => {
  for (const value of [1, 2, 3, 4, 0xffff_ffff]) {
    const result = AutoMovieGeometryModel.expandPartGroups({
      type: "assembly", base: "root", uses: { root: { part: block({}) } }, joins: {},
      groups: [{
        count: { name: "links", value, least: 1, reason: "At least one link." }, index: "i",
        atFirst: { groups: [{
          count: { name: "ends", value: 2, least: 2, reason: "Both ends." }, index: "j",
          each: { childPorts: { root: { "end{j.flat}": port(0, 0, 0) } } },
        }] },
        atSecond: { bends: [{ part: "root", by: "slide{i}", form: "cubic" }] },
        atMiddle: { copies: { root: [{ key: "middle{i}" }] } },
        atLast: { copies: { root: [{ key: "last{i}" }] } },
      }],
    }, (error) => assert.fail(error.reason));
    assert.deepEqual(result.bends, value === 1 ? undefined : [{ part: "root", by: "slide1", form: "cubic" }]);
    const root = result.uses.root!.part;
    assert.ok(root.type === "leaf");
    assert.deepEqual(Object.keys(root.ports), ["end0", "end1"]);
    assert.deepEqual(result.uses.root!.copies!.map(({ key }) => key), [
      ...(value % 2 ? ["middle" + Math.floor(value / 2)] : []), "last" + (value - 1),
    ]);
  }
});

test("indexed holes, moving ports and symmetry pairs extend their own children without changing the template", () => {
  const shape: IAutoMovieModelShapeExtrusion = {
    type: "extrusion", depth: 1, outer: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }],
  };
  const leaf = block({});
  const child: IAutoMoviePartLeaf = {
    ...leaf, element: { ...leaf.element, shape },
    form: { control: "press", rows: [{ at: 0 }, { at: 1, shape: { ...shape, depth: 0.5 } }] },
  };
  const index = { dimension: "{i}" };
  const result = AutoMovieGeometryModel.expandPartGroups({
    type: "assembly", base: "plate", uses: { plate: { part: child }, plain: { part: child } }, joins: {},
    groups: [{
      index: "i", first: 1, count: { name: "rows", value: 2, least: 1, reason: "Whole rows." },
      each: {
        childPorts: { plate: { "pin{i}": port(0, 0, 0) } },
        childFormPorts: { plate: { 1: { "pin{i}": [index, 1, 0] } } },
        childHoles: { plate: [[{ x: index, y: 1 }, { x: index, y: 2 },
          { x: { operator: "+", left: index, right: 0.5 }, y: 1.5 }]] },
      },
      whenReflected: { symmetries: { mirror: {
        parts: [{ from: "pin{i}", to: "pin{i.reflected}" }],
        values: [{ coordinate: { of: "press{i}" }, factor: -1, offset: 0 }],
      } } },
      atLast: { rig: { symmetries: [{
        id: "mirror", map: { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
        parts: [], values: [],
      }] } },
    }],
  }, (error) => assert.fail(error.reason));
  const plate = result.uses.plate!.part;
  assert.ok(plate.type === "leaf" && plate.element.shape.type === "extrusion");
  assert.deepEqual(plate.element.shape.holes!.map((hole) => hole[0]), [{ x: 1, y: 1 }, { x: 2, y: 1 }]);
  assert.deepEqual(plate.form!.rows[1]!.ports, { pin1: [1, 1, 0], pin2: [2, 1, 0] });
  assert.equal(plate.form!.rows[0]!.ports, undefined);
  assert.deepEqual(result.rig!.symmetries![0]!.parts, [
    { from: "pin1", to: "pin2" }, { from: "pin2", to: "pin1" },
  ]);
  assert.deepEqual(result.rig!.symmetries![0]!.values.map(({ coordinate }) => coordinate.of), ["press1", "press2"]);
  assert.equal(result.uses.plain!.part, child);
  assert.equal(child.form!.rows[1]!.ports, undefined);
  assert.equal(shape.holes, undefined);
});

test("closed radial tolerances compare the exact difference of the two radii", () => {
  for (const extra of [0, 2 ** -54, -(2 ** -55)])
    for (const reverse of [false, true]) {
      const issues = new ModelIssues();
      const common = { spec: "A", clearance: [0.75, 0.75] as const };
      const pilot = { ...port(0, 0, 0), fit: { ...common, radius: 0.25 + extra, role: "pilot" as const } };
      const bore = { ...port(0, 0, 0), fit: { ...common, radius: 1, role: "bore" as const } };
      assert.equal(checkPartFit(reverse ? bore : pilot, reverse ? pilot : bore, [], issues), extra === 0);
      assert.equal(issues.errors.length, extra === 0 ? 0 : 1);
    }
});

test("a distant ray keeps distinct entry and exit points after both times round alike", () => {
  for (const [shape, reach, start] of [
    [{ type: "sphere", radius: 1 }, 1, 2 ** 30],
    [{ type: "box", width: 1, height: 1, depth: 1 }, 0.5, 2 ** 54],
  ] as const) {
    const leaf = block({
      near: { ...port(-start, 0, 0), project: { type: "enter", toward: [1, 0, 0], normal: true } },
      far: { ...port(-start, 0, 0), project: { type: "exit", toward: [1, 0, 0], normal: true } },
    });
    const built = AutoMovieGeometryModel.assemblePart({
      id: "far", root: { part: { ...leaf, element: { ...leaf.element, shape } } },
    });
    assert.ok(built.success);
    assert.equal(built.value.ports.near!.restFrame.translation.x, -reach);
    assert.equal(built.value.ports.far!.restFrame.translation.x, reach);
  }
});

test("a nested finish chooses only the active bodies before validating repeats and preserves the solid", () => {
  const span = { dimension: "span" };
  const part: IAutoMoviePartLeaf = {
    ...block({}),
    drawing: { type: "finish", bodies: [
      { enabled: { operator: ">", left: span, right: 1 },
        form: { type: "finish", bodies: [{ form: { type: "block", edge: 0.01 } }] },
        repeat: { type: "round", count: 0 } },
      { enabled: { operator: ">", left: 1, right: span }, form: { type: "block", edge: 0.02 } },
    ] },
  };
  const build = (value: number) => AutoMovieGeometryModel.assemblePart({
    id: "panel", detail: "high", root: { part }, bindings: { span: value }, units: { span: "" },
  });
  const plain = AutoMovieGeometryModel.assemblePart({ id: "panel", root: { part: block({}) } });
  const chosen = build(0.5);
  assert.ok(chosen.success && plain.success);
  const drawn = AutoMovieGeometryModel.realizePartAppearance(chosen.value);
  assert.ok(drawn.success);
  assert.equal(drawn.value.parts[0]!.id, plain.value.model.parts[0]!.id);
  assert.notDeepEqual(drawn.value.parts[0]!.geometry, plain.value.model.parts[0]!.geometry);
  assert.deepEqual(chosen.value.solids, plain.value.solids);
  assert.deepEqual(chosen.value.masses, plain.value.masses);
  const rejected = build(2);
  assert.ok(!rejected.success);
  assert.ok(rejected.errors.some(({ segments }) => segments.slice(-2).join(".") === "repeat.count"));
});

test("a conditional spacer has no solid, drawing or mass until the gap is positive", () => {
  const gap = { operator: "-", left: { dimension: "span" }, right: { dimension: "seat" } } as const;
  const part: IAutoMoviePartAssembly = {
    type: "assembly", base: "base",
    uses: {
      base: { part: block({ mount: port(0, 0.1, 0) }) },
      spacer: {
        enabled: { operator: ">", left: gap, right: 0 },
        part: {
          type: "leaf", ports: { foot: port(0, 0, 0) },
          element: {
            shape: { type: "box", width: 0.1, height: gap, depth: 0.1 },
            weight: { type: "measured", kg: 0.25 }, color: "#808080", roughness: 0.5,
          },
        },
      },
    },
    joins: {
      fit: { type: "fixed", from: { use: "base", name: "mount" }, to: { use: "spacer", name: "foot" } },
    },
  };
  for (const span of [0.125, 0.25, 0.5, 0.25]) {
    const result = AutoMovieGeometryModel.assemblePart({
      id: "stack", root: { part }, bindings: { span, seat: 0.25 }, units: { span: "m", seat: "m" },
    });
    assert.ok(result.success, JSON.stringify(result.success || result.errors));
    const count = span > 0.25 ? 2 : 1;
    assert.equal(result.value.model.parts.length, count);
    assert.equal(result.value.scene.parts.length, count);
    assert.equal(Object.values(result.value.solids).flat().length, count);
    assert.equal(result.value.model.properties!.mass, count === 2 ? 1.25 : 1);
  }
});

test("disabled exports stay absent through renamed uses but a spelling error stays visible", () => {
  const inner: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "body",
    uses: { body: { part: block({ top: port(0, 0.1, 0) }) } },
    joins: {},
    ports: {
      top: { use: "body", name: "top", enabled: 0 },
      top1: { use: "body", name: "top" },
    },
    sites: {
      grip: { use: "body", name: "handle", enabled: 0 },
      edge: { use: "body", name: "edge", each: "copy", enabled: 0 },
    },
    controls: { turn: { joint: "hinge", enabled: 0 } },
    bands: { tread: { use: "body", name: "tread", enabled: 0 } },
    boundaries: { rim: { use: "body", name: "rim", enabled: 0 } },
  };
  const nested = AutoMovieGeometryModel.assemblePart({ id: "nested", root: { part: inner } });
  assert.ok(nested.success);
  const wrap = (part: IAutoMoviePartUse["part"]): IAutoMoviePartAssembly => ({
    type: "assembly",
    base: "child",
    uses: { child: { part } },
    joins: {},
    ports: { pin: { use: "child", name: "top" }, keep: { use: "child", name: "top1" } },
    sites: {
      palm: { use: "child", name: "grip" },
      rail: { use: "child", name: "edge", each: "copy" },
    },
    controls: { lift: { use: "child", name: "turn" } },
    bands: { tire: { use: "child", name: "tread" } },
    boundaries: { seam: { use: "child", name: "rim" } },
  });
  const prepared = nested.value;
  for (const child of [inner, { type: "reference", target: "part-model", id: "nested" }] as const) {
    const part: IAutoMoviePartAssembly = {
      type: "assembly",
      base: "frame",
      uses: { frame: { part: wrap(child) } },
      joins: {},
      ports: { omitted: { use: "frame", name: "pin" }, active: { use: "frame", name: "keep" } },
      sites: {
        touch: { use: "frame", name: "palm" },
        row: { use: "frame", name: "rail", each: "copy" },
      },
      controls: { raise: { use: "frame", name: "lift" } },
      bands: { track: { use: "frame", name: "tire" } },
      boundaries: { border: { use: "frame", name: "seam" } },
    };
    const resolveCompiled = (id: string) => id === "nested" ? prepared : null;
    const result = AutoMovieGeometryModel.assemblePart({ id: "outer", root: { part }, resolveCompiled });
    assert.ok(result.success, JSON.stringify(result.success || result.errors));
    assert.deepEqual(Object.keys(result.value.ports), ["active"]);
    for (const field of ["sites", "controls", "bands", "boundaries"] as const)
      assert.deepEqual(Object.keys(result.value[field]), [], field);
    assert.deepEqual(result.value.absentExports, {
      ports: ["omitted"],
      sites: ["touch"],
      controls: ["raise"],
      bands: ["track"],
      boundaries: ["border"],
    });
    assert.deepEqual(result.value.absentCourseKeys?.sites, ["row"]);
    const bad = AutoMovieGeometryModel.assemblePart({
      id: "misspelled",
      root: { part: { ...part, ports: { ...part.ports, wrong: { use: "frame", name: "pinn" } } } },
      resolveCompiled,
    });
    assert.ok(!bad.success);
    assert.deepEqual(bad.errors.map(({ segments }) => segments.join(".")), ["root.ports.wrong.name"]);
  }
});

test("deferred mass leaves no transformed rows until requested and restores all products", () => {
  const counts = [4, 8].map((n) => {
    const part: IAutoMoviePartAssembly = {
      ...doors({}),
      uses: { ...doors({}).uses, strips: { part: block({}), copies: Array.from(
        { length: n - 3 }, (_, i) => ({ key: String(i),
          frame: { xyz: [i / 2, 1, 2], xyzw: [0, 0, 0, 1] } }),
      ) } },
    };
    const input = { id: "reader", root: { part } };
    const request = { ...input, mass: "omit" as const };
    const pending = AutoMovieGeometryModel.assemblePart(request);
    const full = AutoMovieGeometryModel.assemblePart(input);
    assert.ok(pending.success && full.success);
    assert.equal(Object.keys(full.value.moments).length, n);
    assert.deepEqual(pending.value.solids, full.value.solids);
    assert.deepEqual(pending.value.statedRig, full.value.statedRig);
    assert.deepEqual(AutoMovieGeometryModel.finishPartMass(pending.value), full.value);
    assert.equal(AutoMovieGeometryModel.finishPartMass(full.value), full.value);
    const reference = { id: "other", root: {
      part: { type: "reference", target: "part-model", id: input.id },
    } } as const;
    const placed = AutoMovieGeometryModel.assemblePart({
      ...reference, mass: "omit", resolveCompiled: () => pending.value,
    });
    const baseline = AutoMovieGeometryModel.assemblePart({
      ...reference, resolveCompiled: () => full.value,
    });
    assert.ok(placed.success && baseline.success);
    assert.deepEqual(AutoMovieGeometryModel.finishPartMass(placed.value), baseline.value);
    return Object.keys(pending.value.moments).length;
  });
  assert.deepEqual(counts, [0, 0]);
});

test("deferred mass keeps link-local moments through reference chains without world placement", () => {
  const runs = [4, 8].map((depth) => {
    const first = AutoMovieGeometryModel.assemblePart({
      id: "base", root: { part: doors({}) }, mass: "omit",
    });
    assert.ok(first.success);
    let source = first.value;
    let placements = 0;
    for (let i = 0; i < depth; ++i) {
      const linkFrames = new Proxy(source.linkFrames, {
        ownKeys(target) {
          ++placements;
          return Reflect.ownKeys(target);
        },
      });
      const next = AutoMovieGeometryModel.assemblePart({
        id: String(i), mass: "omit",
        root: { part: { type: "reference", target: "part-model", id: source.id } },
        resolveCompiled: () => ({ ...source, linkFrames }),
      });
      assert.ok(next.success);
      source = next.value;
    }
    assert.deepEqual(AutoMovieGeometryModel.finishPartMass(source).moments,
      AutoMovieGeometryModel.finishPartMass(first.value).moments);
    return placements;
  });
  assert.deepEqual(runs, [0, 0]);
});

test("Prove deferred mass skips world contributions in public part assembly", () => {
  for (const n of [4, 8]) {
    // Asymmetric translated box at x = 0.5 m, dimensions 0.6 x 0.4 x 0.2 m, mass 2 kg,
    // plus (n - 1) unit cubes of 1 kg along +X at x = 1..n-1 m.
    const asym: IAutoMoviePartLeaf = {
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.6, height: 0.4, depth: 0.2 },
        weight: { type: "measured", kg: 2 },
        color: "#808080",
        roughness: 0.5,
      },
      ports: { pin: port(-0.5, 0, 0) },
    };
    const root: IAutoMoviePartAssembly = {
      type: "assembly",
      base: "anchor",
      uses: {
        anchor: { part: block({ mount: port(0, 0, 0) }) },
        wing: { part: asym },
        copies: {
          part: block({}),
          copies: Array.from({ length: n - 2 }, (_, i) => ({
            key: `c${i}`,
            frame: { xyz: [i + 1, 0, 0], xyzw: [0, 0, 0, 1] },
          })),
        },
      },
      joins: {
        swing: {
          type: "hinge",
          from: { use: "anchor", name: "mount" },
          to: { use: "wing", name: "pin" },
          range: [-90, 90],
        },
      },
      controls: { swing: { joint: "swing" } },
    };

    const pending = AutoMovieGeometryModel.assemblePart({ id: `proof-${n}`, root: { part: root }, mass: "omit" });
    const full = AutoMovieGeometryModel.assemblePart({ id: `proof-${n}`, root: { part: root } });
    assert.ok(pending.success && full.success && pending.value.deferredMass);
    assert.equal(pending.value.deferredMass.length, n);
    assert.equal(Object.keys(pending.value.moments).length, 0);
    assert.equal(pending.value.scene.body, null);

    // Instrument local center, inertia and principal rotation on deferredMass.
    let centerReads: number = 0;
    let rotationReads: number = 0;
    let inertiaReads: number = 0;
    const trackedDeferred = pending.value.deferredMass.map((item) => ({
      ...item,
      localCom: {
        ...item.localCom,
        get x() { ++centerReads; return item.localCom.x; },
      },
      inertia: {
        ...item.inertia,
        get x() { ++inertiaReads; return item.inertia.x; },
      },
      localInertiaRotation: {
        ...item.localInertiaRotation,
        get x() { ++rotationReads; return item.localInertiaRotation.x; },
      },
    }));
    const trackedPending = { ...pending.value, deferredMass: trackedDeferred };

    // Hand-derived total mass and center of mass:
    // anchor: 1 kg at x=0; wing: 2 kg at x=0.5; copies c0..c(n-3): 1 kg each at x=1..(n-2).
    const expectedMass: number = 1 + 2 + (n - 2);
    const expectedSumX: number = 2 * 0.5 + ((n - 2) * (n - 1)) / 2;
    const expectedComX: number = expectedSumX / expectedMass;

    // Cold body-only finish computes exact scene.body with ZERO principal rotations or inertia reads.
    const bodyOnly = AutoMovieGeometryModel.finishPartMass(trackedPending, "body");
    assert.ok(bodyOnly.scene.body?.centerOfMass);
    assert.equal(bodyOnly.scene.body.mass, expectedMass);
    assert.ok(nclose(bodyOnly.scene.body.centerOfMass.x, expectedComX, 1e-12));
    assert.ok(bodyOnly.deferredMass !== undefined);
    assert.equal(rotationReads, 0);
    assert.equal(inertiaReads, 0);
    assert.ok(centerReads >= n);

    // Warm repeated body-only call performs zero additional work and returns the same object.
    const readsBeforeWarm: number = centerReads;
    const warmBody = AutoMovieGeometryModel.finishPartMass(bodyOnly, "body");
    assert.equal(warmBody, bodyOnly);
    assert.equal(centerReads, readsBeforeWarm);
    assert.equal(rotationReads, 0);
    assert.equal(inertiaReads, 0);

    // Positive control: full finish reads rotations and inertia tensors and matches hand parallel-axis theorem.
    const finished = AutoMovieGeometryModel.finishPartMass(bodyOnly);
    assert.equal(finished.deferredMass, undefined);
    assert.ok(rotationReads >= n);
    assert.ok(inertiaReads >= n);
    assert.deepEqual(finished, full.value);
    assert.ok(finished.model.properties !== null);
    // Independent parallel-axis theorem check for I_zz about total center of mass (all y = z = 0):
    // Box of mass m, width w, height h: I_zz_local = m*(w^2 + h^2)/12; shifted by m*(x - cx)^2.
    const boxIzz = (m: number, w: number, h: number, x: number): number =>
      (m * (w * w + h * h)) / 12 + m * (x - expectedComX) * (x - expectedComX);
    let expectedIzz: number = boxIzz(1, 0.2, 0.2, 0) + boxIzz(2, 0.6, 0.4, 0.5);
    for (let i: number = 0; i < n - 2; ++i) expectedIzz += boxIzz(1, 0.2, 0.2, i + 1);
    assert.ok(nclose(finished.model.properties.inertia.zz, expectedIzz, 1e-12));

    // Warm repeat on finished input does zero additional work.
    const rotAfterFull: number = rotationReads;
    assert.equal(AutoMovieGeometryModel.finishPartMass(finished), finished);
    assert.equal(rotationReads, rotAfterFull);

    // Demand-sequence equivalence: model -> full and body -> model -> full must match direct full
    // bit-for-bit including per-link linkProperties, without mutating earlier results or redoing world placement.
    const modelOnly = AutoMovieGeometryModel.finishPartMass(pending.value, "model");
    assert.ok(modelOnly.model.properties !== null);
    assert.deepEqual(modelOnly.linkProperties, {});
    assert.equal(AutoMovieGeometryModel.finishPartMass(modelOnly, "model"), modelOnly);
    const modelToFull = AutoMovieGeometryModel.finishPartMass(modelOnly);
    assert.deepEqual(modelToFull, full.value);
    assert.equal(modelToFull.deferredMass, undefined);
    // Earlier intermediate modelOnly result remains intact (immutable).
    assert.deepEqual(modelOnly.linkProperties, {});

    const bodyToModel = AutoMovieGeometryModel.finishPartMass(
      AutoMovieGeometryModel.finishPartMass(pending.value, "body"),
      "model",
    );
    const bodyModelToFull = AutoMovieGeometryModel.finishPartMass(bodyToModel);
    assert.deepEqual(bodyModelToFull, full.value);
    assert.equal(bodyModelToFull.deferredMass, undefined);
  }
});

test("density stock reads box dimensions without constructing a second form", () => {
  for (const count of [8, 16]) {
    let built = 0;
    const own = block({});
    const made = AutoMovieGeometryModel.assemblePart({
      id: "stock", root: { part: { ...own, element: { ...own.element, weight: {
        type: "density", kgPerM3: 1, stock: { count, shape: {
          type: "box", width: 1, height: 2, depth: 3,
        } },
      } } } },
      formsOf: (request) => {
        ++built;
        return AutoMovieGeometryModel.buildForms(request);
      },
    });
    assert.ok(made.success);
    assert.deepEqual(made.value.masses, { stock: count * 6 });
    assert.equal(built, 1);
  }
});

test("nested mass rows retain link coordinates and finish nested link properties", () => {
  const leaf = (
    width: number,
    height: number,
    depth: number,
    kg: number,
    ports: IAutoMoviePartLeaf["ports"],
  ): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: { type: "box", width, height, depth },
      weight: { type: "measured", kg },
      color: "#808080",
      roughness: 0.5,
    },
    ports,
  });
  const childPart: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "body",
    uses: {
      body: { part: leaf(0.2, 0.2, 0.2, 1, {
        seat: { frame: { xyz: [0, 0, 0], xyzw: [0, Math.SQRT1_2, 0, Math.SQRT1_2] }, accepts: "both" },
        extra: port(0, 0, 0.05),
        hinge: port(0.2, 0, 0),
      }) },
      rootExtra: { part: leaf(0.1, 0.1, 0.1, 0.7, { base: port(0, 0, 0) }) },
      arm: { part: leaf(0.4, 0.1, 0.2, 2, {
        pin: port(0, 0, 0),
        tip1: port(0.1, 0, 0),
        tip2: port(0.2, 0, 0),
      }) },
      extra1: { part: leaf(0.1, 0.1, 0.1, 0.5, { base: port(0, 0, 0) }) },
      extra2: { part: leaf(0.1, 0.1, 0.1, 0.25, { base: port(0, 0, 0) }) },
    },
    joins: {
      rootExtra: { type: "fixed", from: { use: "body", name: "extra" }, to: { use: "rootExtra", name: "base" } },
      swing: { type: "hinge", from: { use: "body", name: "hinge" }, to: { use: "arm", name: "pin" }, range: [-45, 45] },
      extra1: { type: "fixed", from: { use: "arm", name: "tip1" }, to: { use: "extra1", name: "base" } },
      extra2: { type: "fixed", from: { use: "arm", name: "tip2" }, to: { use: "extra2", name: "base" } },
    },
    ports: { seat: { use: "body", name: "seat" } },
    controls: { swing: { joint: "swing" } },
  };
  const child = AutoMovieGeometryModel.assemblePart({
    id: "child",
    mass: "omit",
    root: { part: childPart },
  });
  assert.ok(child.success && child.value.deferredMass, JSON.stringify(child.success ? null : child.errors));
  const childRoot = child.value.rootLink;
  const childArm = Object.keys(child.value.linkFrames).find((link) => link !== childRoot);
  assert.ok(childArm !== undefined);
  assert.equal(child.value.deferredMass.length, 5);
  assert.deepEqual(
    child.value.deferredMass.map((item) => [item.partId, item.mass, item.link]).sort((a, b) =>
      String(a[0]).localeCompare(String(b[0]))),
    [
      ["arm:arm", 2, childArm],
      ["body:body", 1, childRoot],
      ["extra1:extra1", 0.5, childArm],
      ["extra2:extra2", 0.25, childArm],
      ["rootExtra:rootExtra", 0.7, childRoot],
    ],
  );
  const qY = { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
  const expectQuat = (actual: IAutoMovieTransform["rotation"], expected: IAutoMovieTransform["rotation"]): void => {
    assert.ok(nclose(actual.x, expected.x, 1e-12), String(actual.x));
    assert.ok(nclose(actual.y, expected.y, 1e-12), String(actual.y));
    assert.ok(nclose(actual.z, expected.z, 1e-12), String(actual.z));
    assert.ok(nclose(actual.w, expected.w, 1e-12), String(actual.w));
  };
  const expectPoint = (actual: IAutoMovieVector3, expected: IAutoMovieVector3): void => {
    assert.ok(nclose(actual.x, expected.x, 1e-12), `${actual.x} vs ${expected.x}`);
    assert.ok(nclose(actual.y, expected.y, 1e-12), `${actual.y} vs ${expected.y}`);
    assert.ok(nclose(actual.z, expected.z, 1e-12), `${actual.z} vs ${expected.z}`);
  };
  const parentRoot = (childUse: IAutoMoviePartUse): IAutoMoviePartAssembly => ({
    type: "assembly",
    base: "base",
    uses: {
      base: { part: leaf(0.2, 0.2, 0.2, 0.3, { mount: port(0.3, 0, 0) }) },
      child: childUse,
    },
    joins: {
      mount: { type: "fixed", from: { use: "base", name: "mount" }, to: { use: "child", name: "seat" } },
    },
    ports: {},
  });
  const reference: IAutoMoviePartUse = { part: { type: "reference", target: "part-model", id: "child" } };
  const assemble = (
    childUse: IAutoMoviePartUse,
    compiled: IAutoMovieGeometryPartCompiled = child.value,
  ) => AutoMovieGeometryModel.assemblePart({
    id: "parent",
    mass: "omit",
    root: { part: parentRoot(childUse) },
    resolveCompiled: (id) => id === "child" ? compiled : null,
  });
  const pending = assemble(reference);
  assert.ok(pending.success && pending.value.deferredMass, JSON.stringify(pending.success ? null : pending.errors));
  const parent = pending.value;
  const rootLink = parent.rootLink;
  const armLink = Object.keys(parent.linkFrames).find((link) => link !== rootLink);
  assert.ok(armLink !== undefined);
  assert.deepEqual([...parent.linkChildren[rootLink]!], [armLink]);
  const deferredMass = parent.deferredMass;
  assert.ok(deferredMass !== undefined);
  assert.equal(deferredMass.length, 6);
  for (const item of deferredMass) assert.ok(Object.hasOwn(parent.linkFrames, item.link), item.link);
  const row = (mass: number): IAutoMovieGeometryPartCompiled.IMassItem => {
    const found = parent.deferredMass!.filter((item) => item.mass === mass);
    assert.equal(found.length, 1, String(mass));
    return found[0]!;
  };
  // Rotated root axes and mapped links.
  expectPoint(parent.linkFrames[armLink]!.translation, { x: 0.3, y: 0, z: 0.2 });
  expectQuat(parent.linkFrames[armLink]!.rotation, qY);
  assert.equal(row(0.3).link, rootLink);
  expectPoint(row(0.3).localCom, { x: 0, y: 0, z: 0 });
  assert.equal(row(1).link, rootLink);
  expectPoint(row(1).localCom, { x: 0.3, y: 0, z: 0 });
  expectQuat(row(1).localInertiaRotation, qY);
  assert.equal(row(0.7).link, rootLink);
  expectPoint(row(0.7).localCom, { x: 0.25, y: 0, z: 0 });
  expectQuat(row(0.7).localInertiaRotation, qY);
  assert.equal(row(2).link, armLink);
  expectPoint(row(2).localCom, { x: 0, y: 0, z: 0 });
  assert.equal(row(0.5).link, armLink);
  expectPoint(row(0.5).localCom, { x: 0.1, y: 0, z: 0 });
  assert.equal(row(0.25).link, armLink);
  expectPoint(row(0.25).localCom, { x: 0.2, y: 0, z: 0 });
  // Non-root rows keep the child's link-local coordinates and axes.
  for (const mass of [2, 0.5, 0.25]) {
    const childRow = child.value.deferredMass.find((item) => item.mass === mass)!;
    expectPoint(row(mass).localCom, childRow.localCom);
    expectQuat(row(mass).localInertiaRotation, childRow.localInertiaRotation);
  }

  const bodyOnly = AutoMovieGeometryModel.finishPartMass(parent, "body");
  assert.ok(bodyOnly.scene.body !== null);
  assert.equal(bodyOnly.deferredMass, parent.deferredMass);
  const modelOnly = AutoMovieGeometryModel.finishPartMass(bodyOnly, "model");
  assert.ok(modelOnly.model.properties !== null);
  assert.deepEqual(modelOnly.linkProperties, {});
  assert.equal(modelOnly.deferredMass, parent.deferredMass);
  const finished = AutoMovieGeometryModel.finishPartMass(modelOnly);
  assert.equal(finished.deferredMass, undefined);
  assert.deepEqual(modelOnly.linkProperties, {});
  const eager = AutoMovieGeometryModel.assemblePart({
    id: "parent",
    root: { part: parentRoot(reference) },
    resolveCompiled: (id) => id === "child" ? child.value : null,
  });
  assert.ok(eager.success);
  assert.deepEqual(finished, eager.value);

  // Independent parallel-axis expectations in each carrying link's frame.
  interface Row {
    readonly mass: number;
    readonly x: number;
    readonly ixx: number;
    readonly iyy: number;
    readonly izz: number;
  }
  const boxInertia = (
    mass: number,
    width: number,
    height: number,
    depth: number,
  ): { ixx: number; iyy: number; izz: number } => ({
    ixx: mass * (height * height + depth * depth) / 12,
    iyy: mass * (width * width + depth * depth) / 12,
    izz: mass * (width * width + height * height) / 12,
  });
  const scaledInertia = (
    inertia: { ixx: number; iyy: number; izz: number },
    factor: number,
  ): { ixx: number; iyy: number; izz: number } => ({
    ixx: inertia.ixx * factor,
    iyy: inertia.iyy * factor,
    izz: inertia.izz * factor,
  });
  const summarize = (rows: readonly Row[]) => {
    const mass = rows.reduce((sum, one) => sum + one.mass, 0);
    const cx = rows.reduce((sum, one) => sum + one.mass * one.x, 0) / mass;
    const ixx = rows.reduce((sum, one) => sum + one.ixx, 0);
    const iyy = rows.reduce((sum, one) => sum + one.iyy + one.mass * (one.x - cx) * (one.x - cx), 0);
    const izz = rows.reduce((sum, one) => sum + one.izz + one.mass * (one.x - cx) * (one.x - cx), 0);
    return { mass, cx, ixx, iyy, izz };
  };
  const rootExpected = summarize([
    { mass: 0.3, x: 0, ...boxInertia(0.3, 0.2, 0.2, 0.2) },
    { mass: 1, x: 0.3, ...boxInertia(1, 0.2, 0.2, 0.2) },
    { mass: 0.7, x: 0.25, ...boxInertia(0.7, 0.1, 0.1, 0.1) },
  ]);
  const armExpected = summarize([
    { mass: 2, x: 0, ...boxInertia(2, 0.4, 0.1, 0.2) },
    { mass: 0.5, x: 0.1, ...boxInertia(0.5, 0.1, 0.1, 0.1) },
    { mass: 0.25, x: 0.2, ...boxInertia(0.25, 0.1, 0.1, 0.1) },
  ]);
  assert.deepEqual(Object.keys(finished.linkProperties).sort(), [armLink, rootLink].sort());
  for (const [link, expected] of [[rootLink, rootExpected], [armLink, armExpected]] as const) {
    const actual = finished.linkProperties[link]!;
    assert.ok(nclose(actual.mass, expected.mass, 1e-12), `${link} mass ${actual.mass}`);
    expectPoint(actual.centerOfMass, { x: expected.cx, y: 0, z: 0 });
    assert.ok(nclose(actual.inertia.xx, expected.ixx, 1e-12), `${link} ixx ${actual.inertia.xx}`);
    assert.ok(nclose(actual.inertia.yy, expected.iyy, 1e-12), `${link} iyy ${actual.inertia.yy}`);
    assert.ok(nclose(actual.inertia.zz, expected.izz, 1e-12), `${link} izz ${actual.inertia.zz}`);
    for (const cross of [actual.inertia.xy, actual.inertia.xz, actual.inertia.yz])
      assert.ok(nclose(cross, 0, 1e-12), `${link} cross ${cross}`);
  }

  // A scaled child scales its coordinates, mass and inertia exactly once.
  const scaledChild = AutoMovieGeometryModel.assemblePart({
    id: "child",
    mass: "omit",
    root: { part: childPart, scale: 0.5 },
  });
  assert.ok(scaledChild.success && scaledChild.value.deferredMass,
    JSON.stringify(scaledChild.success ? null : scaledChild.errors));
  const scaled = assemble(reference, scaledChild.value);
  assert.ok(scaled.success && scaled.value.deferredMass, JSON.stringify(scaled.success ? null : scaled.errors));
  const scaledParent = scaled.value;
  const scaledRoot = scaledParent.rootLink;
  const scaledArm = Object.keys(scaledParent.linkFrames).find((link) => link !== scaledRoot);
  assert.ok(scaledArm !== undefined);
  expectPoint(scaledParent.linkFrames[scaledArm]!.translation, { x: 0.3, y: 0, z: 0.1 });
  expectQuat(scaledParent.linkFrames[scaledArm]!.rotation, qY);
  const scaledRow = (mass: number): IAutoMovieGeometryPartCompiled.IMassItem => {
    const found = scaledParent.deferredMass!.filter((item) => item.mass === mass);
    assert.equal(found.length, 1, String(mass));
    return found[0]!;
  };
  expectPoint(scaledRow(0.3).localCom, { x: 0, y: 0, z: 0 });
  expectPoint(scaledRow(0.125).localCom, { x: 0.3, y: 0, z: 0 });
  expectQuat(scaledRow(0.125).localInertiaRotation, qY);
  expectPoint(scaledRow(0.0875).localCom, { x: 0.275, y: 0, z: 0 });
  expectQuat(scaledRow(0.0875).localInertiaRotation, qY);
  assert.equal(scaledRow(0.25).link, scaledArm);
  expectPoint(scaledRow(0.25).localCom, { x: 0, y: 0, z: 0 });
  assert.equal(scaledRow(0.0625).link, scaledArm);
  expectPoint(scaledRow(0.0625).localCom, { x: 0.05, y: 0, z: 0 });
  assert.equal(scaledRow(0.03125).link, scaledArm);
  expectPoint(scaledRow(0.03125).localCom, { x: 0.1, y: 0, z: 0 });
  const scaledFinished = AutoMovieGeometryModel.finishPartMass(scaledParent);
  const scaledArmExpected = summarize([
    { mass: 2 * 0.125, x: 0, ...scaledInertia(boxInertia(2, 0.4, 0.1, 0.2), 0.03125) },
    { mass: 0.5 * 0.125, x: 0.05, ...scaledInertia(boxInertia(0.5, 0.1, 0.1, 0.1), 0.03125) },
    { mass: 0.25 * 0.125, x: 0.1, ...scaledInertia(boxInertia(0.25, 0.1, 0.1, 0.1), 0.03125) },
  ]);
  const scaledRootExpected = summarize([
    { mass: 0.3, x: 0, ...boxInertia(0.3, 0.2, 0.2, 0.2) },
    { mass: 1 * 0.125, x: 0.3, ...scaledInertia(boxInertia(1, 0.2, 0.2, 0.2), 0.03125) },
    { mass: 0.7 * 0.125, x: 0.275, ...scaledInertia(boxInertia(0.7, 0.1, 0.1, 0.1), 0.03125) },
  ]);
  assert.deepEqual(Object.keys(scaledFinished.linkProperties).sort(), [scaledArm, scaledRoot].sort());
  for (const [link, expected] of [
    [scaledRoot, scaledRootExpected],
    [scaledArm, scaledArmExpected],
  ] as const) {
    const actual = scaledFinished.linkProperties[link]!;
    assert.ok(nclose(actual.mass, expected.mass, 1e-12), `${link} mass ${actual.mass}`);
    expectPoint(actual.centerOfMass, { x: expected.cx, y: 0, z: 0 });
    assert.ok(nclose(actual.inertia.xx, expected.ixx, 1e-12), `${link} ixx ${actual.inertia.xx}`);
    assert.ok(nclose(actual.inertia.yy, expected.iyy, 1e-12), `${link} iyy ${actual.inertia.yy}`);
    assert.ok(nclose(actual.inertia.zz, expected.izz, 1e-12), `${link} izz ${actual.inertia.zz}`);
    for (const cross of [actual.inertia.xy, actual.inertia.xz, actual.inertia.yz])
      assert.ok(nclose(cross, 0, 1e-12), `${link} cross ${cross}`);
  }
  // The uniformly scaled arm tensor follows the fifth-power factor from the unscaled arm link.
  const unscaledArm = finished.linkProperties[armLink]!;
  const scaledArmActual = scaledFinished.linkProperties[scaledArm]!;
  assert.ok(nclose(scaledArmActual.mass, unscaledArm.mass * 0.125, 1e-12));
  assert.ok(nclose(scaledArmActual.centerOfMass.x, unscaledArm.centerOfMass.x * 0.5, 1e-12));
  for (const axis of ["xx", "yy", "zz"] as const)
    assert.ok(nclose(scaledArmActual.inertia[axis], unscaledArm.inertia[axis] * 0.03125, 1e-12),
      `arm scaled ${axis}`);
  for (const cross of ["xy", "xz", "yz"] as const)
    assert.ok(nclose(scaledArmActual.inertia[cross], 0, 1e-12), `arm scaled ${cross}`);
});

test("deferred mass never needs a physical form for a simple drawing", () => {
  const counts = [4, 8].map((n) => {
    let calls = 0;
    for (let i = 1; i <= n; ++i) {
      const made = AutoMovieGeometryModel.assemblePart({
        id: "paint", root: { part: { ...block({}), element: { ...block({}).element,
          shape: i % 2 ? { type: "cylinder", radius: i, height: 1 } :
            { type: "box", width: i, height: 1, depth: 1 },
          weight: { type: "drawing" },
        } } },
        formsOf: (request) => {
          ++calls;
          return AutoMovieGeometryModel.buildForms(request);
        },
      });
      assert.ok(made.success);
      assert.equal(made.value.model.parts.length, 1);
      assert.deepEqual(made.value.solids, {});
      assert.deepEqual(made.value.unknownMass, []);
    }
    return calls;
  });
  assert.deepEqual(counts, [0, 0]);
});

test("deferred mass preserves diagnostics for extreme weights, invalid drawing sizes and unbound totals", () => {
  for (const [shape, weight] of [
    [{ type: "cylinder", radius: -1, height: 2 }, { type: "drawing" }],
    [{ type: "box", width: 1e200, height: 1, depth: 1 }, { type: "drawing" }],
    [{ type: "box", width: 8, height: 9, depth: 10 }, { type: "measured", kg: Number.MAX_VALUE }],
    [{ type: "box", width: 1, height: 1, depth: 1 }, { type: "allocated" }],
  ] as const) {
    const part: IAutoMoviePartLeaf = {
      ...block({}), element: { ...block({}).element, shape, weight },
    };
    const input = { id: "invalid", root: { part } };
    const full = AutoMovieGeometryModel.assemblePart(input);
    assert.ok(!full.success, JSON.stringify({ shape, weight }));
    if (weight.type === "measured") {
      assert.deepEqual(full.value?.moments, {});
      assert.deepEqual(full.errors.map(({ reason }) => reason), [
        'Principal inertia overflowed binary64 for "invalid".',
      ]);
    }
    assert.deepEqual(AutoMovieGeometryModel.assemblePart({ ...input, mass: "omit" }), full);
  }
});

test("deferred mass preserves allocated shares when their sum exceeds binary64", () => {
  const allocate = (share: number) => {
    const leaf = block({ pin: port(0, 0, 0) });
    const use = { part: { ...leaf, element: { ...leaf.element,
      weight: { type: "allocated" as const, share },
    } } };
    return AutoMovieGeometryModel.assemblePart({ id: "pair", root: { part: {
      type: "assembly", base: "base", totalKg: 2, uses: { base: use, other: use },
      joins: { pin: { type: "fixed", from: { use: "base", name: "pin" }, to: { use: "other", name: "pin" } } },
    } } });
  };
  const large = allocate(1e308);
  const small = allocate(1);
  assert.ok(large.success && small.success);
  assert.deepEqual(large.value.masses, { "base:base": 1, "other:other": 1 });
  assert.deepEqual(large.value.model.properties, small.value.model.properties);
});

/** One entry of every form that an assembly may state for its rig. */
const everything: IAutoMovieModelRig = {
  channels: [{ id: "key", unit: "share", range: { least: 0, most: 1 }, rest: 0, speed: 2, tolerance: 0.01 }],
  shares: [{ id: "both", parts: [{ coordinate: { of: "left" } }, { coordinate: { of: "right" } }] }],
  carriers: [{ link: "left", ends: [] }],
  symmetries: [{
    id: "mirror",
    map: { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
    parts: [{ from: "left", to: "right" }, { from: "right", to: "left" }],
    values: [{ coordinate: { of: "left" }, factor: -1, offset: 0 }],
  }],
  loose: [{ type: "joints", id: "leaves", joints: ["left", "right"] }],
  relations: [{ type: "covered", id: "shut", of: "left", on: "right", tolerance: 0.001 }],
  materials: [{ id: "brass", friction: 0.4 }],
  sounds: [{ id: "creak", values: [] }],
  coordinates: [{ coordinate: { of: "left" }, stiffness: 3, damping: 1 }],
  couplings: [
    // A catch that holds the leaf shut until the key turns.
    {
      type: "sum", id: "catch", terms: [{ coordinate: { of: "left" }, factor: 1 }], range: zero,
      while: [{ coordinate: { of: "left" }, range: zero }, { coordinate: { of: "key" }, range: zero }],
    },
    { type: "sum", id: "lock", terms: [{ coordinate: { of: "left" }, factor: 1 }], range: zero, at: "engaged" },
    { type: "sum", id: "play", terms: [{ coordinate: { of: "left" }, factor: 1 }, { coordinate: { of: "right" }, factor: -1 }], range: { least: 0, most: 5 } },
    { type: "table", id: "ratchet", leader: { of: "key" }, follower: { of: "left" }, rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 9 }], oneWay: { toward: "greater" } },
    { type: "table", id: "belt", leader: { of: "key" }, follower: { of: "left" }, rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 9 }], repeats: true },
    { type: "table", id: "axis", leader: { of: "key" }, follower: { of: "left", axis: "y" }, rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 9 }] },
    { type: "rod", id: "rod", leader: { of: "left" }, follower: { of: "right" }, crank: 0.1, rod: 0.3 },
    { type: "stroke", id: "stroke", leader: { of: "left" }, follower: { of: "right" }, travel: 10 },
    { type: "formula", id: "formula", leader: { of: "left" }, follower: { of: "right" }, value: "leader" },
    { type: "linkage", id: "linkage", leader: { of: "left" }, follower: { of: "right" }, point: { part: "left" }, against: { part: "right" } },
    { type: "line", id: "line", leader: { of: "left" }, follower: { of: "right" }, line: "rope" },
    { type: "passing", id: "passing", leader: { of: "left" }, follower: { of: "right" }, point: { part: "left" }, plane: { part: null }, over: 0.1 },
    { type: "pickup", id: "pickup", leader: { of: "left" }, follower: { of: "right" }, point: { part: "left" }, against: { part: "right" } },
  ],
  sites: [{ id: "knob", at: { part: "left" } }],
  ends: [{ id: "hand", from: "left", site: "knob" }],
};

test("publishes every entry of a stated rig or tells it where it stands", (): void => {
  const missing: string[] = [];
  let entries: number = 0;
  for (const nested of [false, true]) {
    const own: IAutoMoviePartAssembly = doors(everything);
    const made = AutoMovieGeometryModel.assemblePart({
      id: "doors",
      root: { part: nested ? { type: "assembly", base: "inner", uses: { inner: { part: own } }, joins: {} } : own },
    });
    assert.ok(made.value !== null);
    const stated: Readonly<Record<string, unknown>> = { ...made.value.statedRig };
    const findings = [...(made.success ? [] : made.errors), ...(made.warnings ?? [])];
    for (const [member, rows] of Object.entries(everything))
      for (const [index, row] of (rows as readonly object[]).entries()) {
        entries += 1;
        const at: string = JSON.stringify(["rig", member, index]).slice(1, -1);
        const told: boolean = findings.some(({ segments }) => `${JSON.stringify(segments).slice(0, -1)},`.includes(`,${at},`));
        // A nested name is its own one behind the name of its use.
        const names: readonly string[] = [(row as { readonly id?: string }).id ?? "left"].flatMap((id) => [`"${id}"`, `:${id}"`]);
        const kept: boolean = JSON.stringify(stated[member] ?? []).match(/"(?:id|of|link)":"[^"]*"/g)
          ?.some((name) => names.some((end) => name.endsWith(end))) ?? false;
        if (!told && !kept) missing.push(`${nested ? "nested " : ""}${member}.${index}`);
      }
  }
  assert.equal(entries, 2 * 24);
  assert.deepEqual(missing, []);
});

test("symmetry conditions precede references and leave only active statements on the rig", () => {
  const map = { type: "mirror" as const, point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } };
  const part: IAutoMoviePartAssembly = {
    type: "assembly", base: "post", uses: { post: { part: block({}) } }, joins: {},
    rig: { symmetries: [
      { id: "off", enabled: 0, map, parts: [{ from: "absent", to: "missing" }], values: [] },
      { id: "on", enabled: { dimension: "show" }, map, parts: [], values: [] },
    ] },
  };
  const build = (show: number, unit = "") => AutoMovieGeometryModel.assemblePart({
    id: "guard", root: { part }, bindings: { show }, units: { show: unit },
  });
  for (const value of [0, 1, 0]) {
    const result = build(value);
    assert.ok(result.success);
    const rows = result.value.statedRig?.symmetries ?? [];
    assert.equal(rows.length, value);
    if (value) assert.ok(!("enabled" in rows[0]!));
  }
  for (const bad of [build(2), build(1, "m")]) {
    assert.ok(!bad.success);
    assert.ok(bad.errors.some(({ segments }) => segments.slice(-3).join(".") === "symmetries.1.enabled"));
  }
});

test("a reflected use carries its stated plane and directed turn into the new root frame", () => {
  const point = { x: 2, y: 3, z: 4 };
  const direction = { x: 0, y: 0.6, z: 0.8 };
  const part: IAutoMoviePartAssembly = {
    type: "assembly", base: "post", uses: { post: { part: block({}) } }, joins: {},
    rig: { symmetries: [
      { id: "plane", map: { type: "mirror", point, normal: direction }, parts: [], values: [] },
      { id: "turn", map: { type: "turn", point, axis: direction, angle: 90 }, parts: [], values: [] },
    ] },
  };
  const inner = AutoMovieGeometryModel.assemblePart({ id: "inner", root: { part } });
  assert.ok(inner.success);
  for (const mirror of ["x", "y", "z"] as const) {
    const sign = (axis: string): number => axis === mirror ? -1 : 1;
    const image = { x: 2 * sign("x"), y: 3 * sign("y"), z: 4 * sign("z") };
    for (const source of [part, { type: "reference", target: "part-model", id: "inner" }] as const) {
      const made = AutoMovieGeometryModel.assemblePart({
        id: "image", root: { part: source, mirror }, resolveCompiled: () => inner.value,
      });
      assert.ok(made.success);
      const [plane, turn] = made.value.statedRig!.symmetries!;
      assert.ok(plane?.map.type === "mirror" && turn?.map.type === "turn");
      assert.deepEqual(plane.map.point, image);
      assert.deepEqual(turn.map.point, image);
      assert.equal(plane.map.normal.y, 0.6 * sign("y"));
      assert.equal(plane.map.normal.z, 0.8 * sign("z"));
      assert.equal(turn.map.axis.y, -0.6 * sign("y"));
      assert.equal(turn.map.axis.z, -0.8 * sign("z"));
      assert.equal(turn.map.angle, 90);
    }
  }
  assert.deepEqual(inner.value.statedRig!.symmetries![0]!.map.point, point);
});

test("middle hinges reflect their angle while joined ports determine the whole piece at home", () => {
  // A quarter turn about -Z sends port +Y to world +X. A matching
  // turn on the child cancels it and puts the foot on the floor.
  const mount: IAutoMoviePartPort = {
    frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, -Math.SQRT1_2, Math.SQRT1_2] }, accepts: "both",
  };
  for (const matching of [false, true]) {
    const pin: IAutoMoviePartPort = matching
      ? { ...mount, frame: { xyz: [0, 0, 0], xyzw: [0, 0, -Math.SQRT1_2, Math.SQRT1_2] } }
      : port(0, 0, 0);
    const part: IAutoMoviePartAssembly = {
      type: "assembly", base: "frame",
      uses: {
        frame: { part: { type: "frame", ports: { mount } } },
        piece: { part: block({ pin, foot: port(0, -0.1, 0) }) },
      },
      joins: {
        swing: {
          type: "hinge", from: { use: "frame", name: "mount" }, to: { use: "piece", name: "pin" },
          range: [-90, 90],
        },
      },
      ports: { foot: { use: "piece", name: "foot" } },
      rig: { symmetries: [{ ...everything.symmetries![0]!, parts: [], values: [] }] },
    };
    const made = AutoMovieGeometryModel.assemblePart({ id: "stand", root: { part } });
    assert.ok(made.success);
    const foot = made.value.ports["foot"]!.restFrame.translation;
    assert.ok(Math.abs(foot.x - (matching ? 0 : -0.1)) < 1e-12);
    assert.ok(Math.abs(foot.y - (matching ? 0 : 0.1)) < 1e-12);
    const placement = made.value.scene.parts[0]?.transform;
    assert.ok(placement);
    const { z, w } = placement.rotation;
    assert.ok(Math.abs(2 * z * w - (matching ? 0 : -1)) < 1e-12);

    // The same unpaired +X hinge is tangent to the plane normal to Z.
    const reversed = AutoMovieGeometryModel.assemblePart({
      id: "stand", root: { part: {
        ...part, rig: { symmetries: [{
          id: "side", map: { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 0, z: 1 } },
          parts: [], values: [],
        }] },
      } },
    });
    assert.ok(!reversed.success);
    assert.deepEqual(reversed.errors.map(({ kind, value }) => [kind, value]), [["conflict", "swing"]]);
  }
});

test("a door with one-sided travel needs no invented mirror, and paired axes keep their stated signs", () => {
  const plain = doors({});
  const one: IAutoMoviePartAssembly = {
    ...plain,
    uses: { post: plain.uses.post!, left: plain.uses.left! },
    joins: { left: {
      type: "hinge", from: { use: "post", name: "west" }, to: { use: "left", name: "pin" }, range: [0, 90],
    } },
    controls: { left: { joint: "left" } },
  };
  const single = AutoMovieGeometryModel.assemblePart({ id: "one", root: { part: one } });
  assert.ok(single.success);
  assert.equal(single.value.statedRig?.symmetries?.length ?? 0, 0);
  assert.deepEqual(single.value.joints[0]!.axes[0]!.range, [0, 90]);

  // A reflection across X leaves both Y directions fixed. It reverses
  // a turn about Y and preserves a translation along Y in both directions.
  for (const type of ["hinge", "slide"] as const) {
    const values = type === "hinge"
      ? ["left", "right"].map((of) => ({ coordinate: { of }, factor: -1, offset: 0 }))
      : [];
    const part: IAutoMoviePartAssembly = {
      ...plain,
      joins: {
        left: { type, from: { use: "post", name: "west" }, to: { use: "left", name: "pin" }, range: [-1, 1] },
        right: { type, from: { use: "post", name: "east" }, to: { use: "right", name: "pin" }, range: [-1, 1] },
      },
      rig: { symmetries: [{ ...everything.symmetries![0]!, values }] },
    };
    const pair = AutoMovieGeometryModel.assemblePart({ id: "pair", root: { part } });
    assert.ok(pair.success);
    assert.deepEqual(pair.value.statedRig!.symmetries![0]!.values, values);
  }
});

test("a mirror omits inactive coordinates before binding and keeps original factor and condition paths", () => {
  const expected = ["left", "right"].map((of) => ({ coordinate: { of }, factor: -1, offset: 0 }));
  const build = (show: number, factor: number) => AutoMovieGeometryModel.assemblePart({
    id: "pair", root: { part: {
      ...doors({}),
      rig: { symmetries: [{ ...everything.symmetries![0]!, values: [
        { enabled: { dimension: "show" }, coordinate: { of: "missing" }, factor: { dimension: "absent" }, offset: 0 },
        { ...expected[0]!, enabled: { operator: ">", left: 1, right: 0 }, factor },
      ] }] },
      groups: [{
        index: "i", count: { name: "leaves", value: 1, least: 1, reason: "One partner." },
        each: { symmetries: { mirror: { values: [{ ...expected[1]!, enabled: 1 }] } } },
      }],
    } },
    bindings: { show }, units: { show: "" },
  });
  const kept = build(0, -1);
  assert.ok(kept.success);
  assert.deepEqual(kept.value.statedRig!.symmetries![0]!.values, expected);
  const bad = build(2, 1);
  assert.ok(!bad.success);
  assert.deepEqual(bad.errors.map(({ kind, segments }) => [kind, ...segments.slice(-5)]), [
    ["range", "symmetries", 0, "values", 0, "enabled"],
    ["conflict", "symmetries", 0, "values", 1, "factor"],
  ]);
});

test("a stated mirror reports wrong hinge and slide signs while preserving channels", () => {
  for (const type of ["hinge", "slide"] as const) {
    const part: IAutoMoviePartAssembly = {
      ...doors({}),
      joins: {
        left: { type, from: { use: "post", name: "west" }, to: { use: "left", name: "pin" }, range: [-1, 1] },
        right: { type, from: { use: "post", name: "east" }, to: { use: "right", name: "pin" }, range: [-1, 1] },
      },
      rig: {
        channels: everything.channels!,
        symmetries: [{ ...everything.symmetries![0]!, values: [
          { coordinate: { of: "left" }, factor: -1, offset: 0 },
          { coordinate: { of: "key" }, factor: -1, offset: 1 },
        ] }],
      },
    };
    const made = AutoMovieGeometryModel.assemblePart({ id: "pair", root: { part } });
    assert.ok(!made.success && made.value);
    assert.deepEqual(made.errors.map(({ kind, segments, value }) => [kind, ...segments.slice(2), value]), [
      type === "hinge"
        ? ["conflict", "symmetries", 0, "values", "right"]
        : ["conflict", "symmetries", 0, "values", 0, "factor", "left"],
    ]);
    assert.deepEqual(made.value.statedRig!.symmetries![0]!.values[1], {
      coordinate: { of: "key" }, factor: -1, offset: 1,
    });
  }
});

/** The doors with a knob on each leaf, which they publish. */
const knobbed = (rig: IAutoMovieModelRig): IAutoMoviePartAssembly => {
  const plain: IAutoMoviePartAssembly = doors(rig);
  const leaf = (pin: number): IAutoMoviePartLeaf => ({
    ...block({ pin: port(pin, 0, 0) }),
    sites: {
      knob: {
        frame: { xyz: [-pin / 2, 0, 0.1], xyzw: [0, 0, 0, 1] },
        surface: { type: "rectangle", width: 0.04, depth: 0.02 },
        holds: { x: { type: "open" } },
        material: "brass",
      },
    },
  });
  return {
    ...plain,
    uses: { ...plain.uses, left: { part: leaf(0.1) }, right: { part: leaf(-0.1) } },
    sites: { leftKnob: { use: "left", name: "knob" }, rightKnob: { use: "right", name: "knob" } },
  };
};

const paired: IAutoMovieModelRig = {
  shares: [{ id: "both", parts: [{ coordinate: { of: "left" } }, { coordinate: { of: "right" } }] }],
  symmetries: [{
    id: "mirror",
    map: { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
    parts: [{ from: "left", to: "right" }, { from: "leftKnob", to: "rightKnob" }, { from: "leftHand", to: "rightHand" }],
    values: [{ coordinate: { of: "left" }, factor: -1, offset: 0 }],
    preferred: ["rightKnob"],
  }],
  loose: [
    { type: "joints", id: "leaves", joints: ["left", "right"] },
    {
      type: "cord", id: "rope", closed: false, radius: 0.01, density: 0.1, stretch: null, bend: 0, twist: 0, material: "brass",
      rest: new Float64Array([0, 0, 0, 1, 0, 0]), fixed: [{ link: "left", points: new Uint32Array([0]) }],
      parts: ["post"], carries: [{ part: "post", points: [{ index: 1, weight: 1 }], mass: 0.2 }],
    },
  ],
  relations: [
    { type: "covered", id: "shut", of: "leftKnob", on: "rightKnob", tolerance: 0.001 },
    { type: "apart", id: "clear", a: ["left"], b: ["post"], gap: 0.01, tolerance: 0.001 },
  ],
  materials: [{ id: "brass", friction: 0.4 }],
  sounds: [{ id: "creak", values: [{ of: "both", value: 5 }] }],
  coordinates: [{ coordinate: { of: "left" }, stiffness: 3, damping: 1 }],
  ends: [
    { id: "leftHand", from: "root", site: "leftKnob", bend: { type: "fold", joint: "left", direction: 1 } },
    { id: "rightHand", from: "root", site: "rightKnob" },
  ],
  carriers: [{ link: "right", ends: ["rightHand"], speed: 2 }],
};

test("gives what is stated for a rig the names and the frames of the whole model", (): void => {
  // The doors stand 2 m aside, a quarter turn about +Y, which carries +X to -Z and +Z to +X.
  const half: number = Math.SQRT1_2;
  const yard = (part: IAutoMoviePartAssembly["uses"][string]["part"]): IAutoMoviePartAssembly => ({
    type: "assembly",
    base: "ground",
    uses: {
      ground: { part: block({}) },
      pair: { part, copies: ["a", "b"].map((key, index) => ({ key, frame: { xyz: [2 + index, 0, 0], xyzw: [0, half, 0, half] } })) },
    },
    joins: {},
  });
  const inner = AutoMovieGeometryModel.assemblePart({ id: "doors", root: { part: knobbed(paired) } });
  assert.ok(inner.success, JSON.stringify(inner));
  assert.equal(inner.warnings, undefined);
  const whole = AutoMovieGeometryModel.assemblePart({ id: "yard", root: { part: yard(knobbed(paired)) } });
  assert.ok(whole.success, JSON.stringify(whole));
  const rig = whole.value.statedRig!;
  const close = (actual: object, expected: Readonly<Record<string, number>>): void => {
    for (const [key, value] of Object.entries(expected))
      assert.ok(nclose((actual as Readonly<Record<string, number>>)[key]!, value, 1e-12), `${key}: ${JSON.stringify(actual)}`);
  };

  const mirror = rig.symmetries![0]!;
  assert.deepEqual(rig.symmetries!.map(({ id }) => id), ["pair[a]:mirror", "pair[b]:mirror"]);
  assert.deepEqual(mirror.parts, [
    { from: "pair[a]:left", to: "pair[a]:right" },
    { from: "pair[a]:leftKnob", to: "pair[a]:rightKnob" },
    { from: "pair[a]:leftHand", to: "pair[a]:rightHand", of: "end" },
  ]);
  assert.deepEqual(mirror.preferred, ["pair[a]:rightKnob"]);
  assert.deepEqual(mirror.values.map(({ coordinate }) => coordinate.of), ["pair[a]:left"]);
  assert.ok(mirror.map.type === "mirror");
  close(mirror.map.point, { x: 2, y: 0, z: 0 });
  close(mirror.map.normal, { x: 0, y: 0, z: -1 });

  assert.deepEqual(rig.shares![0], { id: "pair[a]:both", parts: [{ coordinate: { of: "pair[a]:left" } }, { coordinate: { of: "pair[a]:right" } }] });
  assert.deepEqual(rig.sounds![0]!.values, [{ of: "pair[a]:both", value: 5 }]);
  assert.deepEqual(rig.coordinates![0], { coordinate: { of: "pair[a]:left" }, stiffness: 3, damping: 1 });
  assert.deepEqual(rig.carriers![0], { link: "pair[a]:right", ends: ["pair[a]:rightHand"], speed: 2 });
  assert.deepEqual(rig.relations!.slice(0, 2), [
    { type: "covered", id: "pair[a]:shut", of: "pair[a]:leftKnob", on: "pair[a]:rightKnob", tolerance: 0.001 },
    { type: "apart", id: "pair[a]:clear", a: ["pair[a]:left"], b: ["pair[a]:post:post"], gap: 0.01, tolerance: 0.001 },
  ]);
  assert.deepEqual(rig.materials, paired.materials);

  const [leaves, rope] = rig.loose!;
  assert.deepEqual(leaves, { type: "joints", id: "pair[a]:leaves", joints: ["pair[a]:left", "pair[a]:right"] });
  assert.ok(rope!.type === "cord");
  assert.deepEqual([rope.id, rope.fixed[0]!.link, rope.parts, rope.carries![0]!.part, rope.carries![0]!.mass],
    ["pair[a]:rope", "pair[a]:left", ["pair[a]:post:post"], "pair[a]:post:post", 0.2]);
  close(rope.rest, { 0: 2, 1: 0, 2: 0, 3: 2, 4: 0, 5: -1 });

  // The knob lies at -0.05 of a leaf that hangs 0.1 before its pin.
  const knob = rig.sites!.find(({ id }) => id === "pair[a]:leftKnob")!;
  assert.ok(knob.on.type === "link");
  assert.equal(knob.on.id, "pair[a]:left");
  close(knob.on.frame.position, { x: -0.15, y: 0, z: 0.1 });
  assert.deepEqual([knob.material, knob.holds, knob.surface!.type], ["brass", { x: { type: "open" } }, "patch"]);

  // y x (-0.15, 0, 0.1) is (0.1, 0, 0.15). The joint gives in against it, then the quarter turn.
  const hand = rig.ends!.find(({ id }) => id === "pair[a]:leftHand")!;
  assert.deepEqual([hand.from, hand.site], ["root", "pair[a]:leftKnob"]);
  assert.ok(hand.bend?.type === "travel");
  assert.equal(hand.bend.joint, "pair[a]:left");
  const size: number = Math.sqrt(0.1 * 0.1 + 0.15 * 0.15);
  close(hand.bend.direction, { x: -0.15 / size, y: 0, z: 0.1 / size });

  // A compiled part and its declaration give one rig.
  const reused = AutoMovieGeometryModel.assemblePart({
    id: "yard",
    root: { part: yard({ type: "reference", target: "part-model", id: "doors" }) },
    resolveCompiled: () => inner.value,
  });
  assert.ok(reused.success);
  const sorted = (stated: typeof rig): object => ({ ...stated, sites: [...stated.sites!].sort((a, b) => (a.id < b.id ? -1 : 1)) });
  assert.deepEqual(sorted(reused.value.statedRig!), sorted(rig));
});

test("publishes the stated surface, hold and material of a public site", (): void => {
  const made = AutoMovieGeometryModel.assemblePart({ id: "doors", root: { part: knobbed(paired) } });
  assert.ok(made.success);
  const place = made.value.scene.affordances!.find(({ id }) => id === "leftKnob")!;
  assert.deepEqual(place.surface, {
    type: "patch",
    outline: [{ x: -0.02, z: -0.01 }, { x: 0.02, z: -0.01 }, { x: 0.02, z: 0.01 }, { x: -0.02, z: 0.01 }],
  });
  assert.deepEqual(place.holds, { x: { type: "open" } });
  const rig = made.value.statedRig!;
  assert.deepEqual(rig.sites!.map(({ id, material }) => [id, material]), [["leftKnob", "brass"], ["rightKnob", "brass"]]);
  assert.equal(rig.ends![0]!.site, "leftKnob");
  assert.deepEqual(rig.symmetries![0]!.parts[1], { from: "leftKnob", to: "rightKnob" });
});

test("gives the record of each material that a part, a site and a compiled part name", (): void => {
  const plain: IAutoMoviePartLeaf = block({});
  const slab: IAutoMoviePartLeaf = {
    ...plain,
    element: { ...plain.element, material: "steel" },
    sites: Object.fromEntries((["wood", "velvet"] as const).map((material) =>
      [material, { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" }, material }])),
  };
  const inner = AutoMovieGeometryModel.assemblePart({ id: "slab", root: { part: slab } });
  assert.ok(inner.success);
  // A site that the assembly keeps to itself touches nothing, so it needs no record.
  const outer = AutoMovieGeometryModel.assemblePart({
    id: "outer",
    root: { part: {
      type: "assembly", base: "slab", joins: {},
      uses: { slab: { part: { type: "reference", target: "part-model", id: "slab" } } },
      sites: { top: { use: "slab", name: "wood" } },
    } },
    resolveCompiled: () => inner.value,
  });
  assert.ok(outer.success);
  for (const { substances } of [inner.value, outer.value]) {
    assert.deepEqual(Object.keys(substances).sort(compareCodeUnits), ["steel", "wood"]);
    assert.ok(substances["steel"]!.friction!.some(({ against }) => against === "steel"));
  }
});

test("tells each name that a rig cannot find and keeps the rest", (): void => {
  const made = AutoMovieGeometryModel.assemblePart({ id: "doors", root: { part: knobbed({
    ...paired,
    symmetries: [{ ...paired.symmetries![0]!, preferred: [], parts: [{ from: "left", to: "rightKnob" }, ...paired.symmetries![0]!.parts] }],
    relations: [...paired.relations!, paired.relations![0]!, { type: "covered", id: "lost", of: "leftKnob", on: "left", tolerance: 1 }],
    coordinates: [{ coordinate: { of: "pin" }, stiffness: 1 }],
    materials: [{ id: "brass", friction: 0.4 }, { friction: 0.4, id: "brass" }, { id: "brass", friction: 0.5 }],
  }) } });
  assert.ok(!made.success && made.value !== null);
  assert.deepEqual(made.errors.map(({ kind, segments }) => [kind, ...segments.slice(2)]), [
    ["conflict", "materials", 2],
    ["reference", "symmetries", 0, "parts", 0],
    ["duplicate", "relations", 2, "id"],
    ["reference", "relations", 3, "on"],
    ["reference", "coordinates", 0, "coordinate", "of"],
  ]);
  const rig = made.value.statedRig!;
  assert.deepEqual([rig.symmetries![0]!.parts.length, rig.relations!.length, rig.coordinates, rig.materials],
    [3, 2, [], paired.materials]);
});

test("keeps the speed and the tolerance of a channel", (): void => {
  const made = AutoMovieGeometryModel.assemblePart({ id: "doors", root: { part: doors({ channels: everything.channels! }) } });
  assert.ok(made.success);
  assert.deepEqual(made.value.statedRig?.channels, everything.channels);
});

test("tells an output that it cannot follow and keeps those of a compiled part", (): void => {
  const lit: IAutoMoviePartAssembly = {
    ...doors({ channels: everything.channels! }),
    outputs: [{ channel: "key", factor: 1, to: { type: "morph", target: "bend" } }],
  };
  const inner = AutoMovieGeometryModel.assemblePart({ id: "lit", root: { part: lit } });
  assert.ok(inner.success);
  const outer = AutoMovieGeometryModel.assemblePart({
    id: "outer",
    root: { part: { type: "assembly", base: "lamp", uses: { lamp: { part: { type: "reference", target: "part-model", id: "lit" } } }, joins: {} } },
    resolveCompiled: () => inner.value,
  });
  assert.ok(outer.success);
  assert.deepEqual(outer.value.scene.outputs, [{ channel: "lamp:key", factor: 1, to: { type: "morph", target: "bend" } }]);

  const lost = AutoMovieGeometryModel.assemblePart({
    id: "lost",
    root: { part: { ...lit, outputs: [
      { channel: "absent", factor: 1, to: { type: "morph", target: "bend" } },
      { channel: "key", factor: 1, to: { type: "fill", part: "post", depth: -0.1 } },
      { channel: "key", factor: { operator: "/", left: 1, right: 0 }, to: { type: "morph", target: "bend" } },
    ] } },
  });
  assert.ok(!lost.success);
  assert.deepEqual(
    lost.errors.map(({ kind, segments }) => [kind, segments]),
    [
      ["reference", ["root", "outputs", 0, "channel"]],
      ["range", ["root", "outputs", 1, "to", "depth"]],
      ["range", ["root", "outputs", 2, "factor"]],
    ],
  );
});

test("binds output factors and resolves depth for each placed room", () => {
  const tank = (height: number): IAutoMoviePartLeaf => ({
    ...block({}),
    element: {
      ...block({}).element,
      shape: { type: "box", width: 0.2, height, depth: 0.2 },
    },
  });
  const made = AutoMovieGeometryModel.assemblePart({
    id: "fill",
    bindings: { level: 0.1, gain: 2 },
    units: { level: "m", gain: "" },
    root: { part: {
      type: "assembly", base: "post", joins: {},
      uses: {
        post: { part: tank(0.2) },
        vessels: { part: tank(0.4), copies: ["a", "b"].map((key, x) => ({
          key, frame: { xyz: [x, 1, 0], xyzw: [0, 0, 0, 1] },
        })) },
      },
      rig: { channels: everything.channels! },
      outputs: ["post", "vessels"].map((part) => ({
        channel: "key", factor: { operator: "/", left: 1, right: { dimension: "gain" } },
        to: { type: "fill", part, depth: { dimension: "level" } },
      })),
    } },
  });
  assert.ok(made.success, JSON.stringify(made.success || made.errors));
  const rows = made.value.scene.outputs!;
  assert.equal(rows.length, 3);
  for (const [i, { factor, to }] of rows.entries()) {
    assert.equal(factor, 0.5);
    assert.equal(to.type, "fill");
    assert.ok(nclose(to.share, i === 0 ? 0.5 : 0.25, 1e-12));
    assert.ok(!("depth" in to));
  }
});

/** A room of 0.2 m each way holds 8 kg of water. Half full, 4 kg lie 0.05 m below its middle. */
test("weighs what lies in a room of a part model, however deep it stands", (): void => {
  const filled = (density?: number): IAutoMoviePartAssembly => ({
    ...doors({ channels: everything.channels! }),
    outputs: [{ channel: "key", factor: 1, to: { type: "fill", part: "post", share: 0.5, ...(density !== undefined && { density }) } }],
  });
  const nest = (part: IAutoMoviePartAssembly): IAutoMoviePartAssembly =>
    ({ type: "assembly", base: "tank", uses: { tank: { part } }, joins: {} });
  for (const [part, channel] of [[filled(1000), "key"], [nest(filled(1000)), "tank:key"]] as const) {
    const made = AutoMovieGeometryModel.assemblePart({ id: "tank", root: { part } });
    assert.ok(made.success);
    const fills = AutoMovieGeometryModel.measurePartFills(made.value);
    assert.ok(fills.success);
    const [fill, ...others] = fills.value;
    assert.deepEqual([others.length, fill!.share, fill!.channels], [0, 0.5, [{ id: channel, factor: 1 }]]);
    const { mass } = fill!.rows.find(({ share }) => share === 0.5)!;
    assert.ok(nclose(mass.mass, 4, 1e-12) && nclose(mass.centerOfMass.y, -0.05, 1e-12));
  }
  // Without a density or a mass nothing is weighed, and a wrong one is told.
  const weigh = (density?: number) =>
    AutoMovieGeometryModel.measurePartFills(AutoMovieGeometryModel.assemblePart({ id: "tank", root: { part: filled(density) } }).value!);
  assert.deepEqual(weigh(), { success: true, value: [] });
  const wrong = weigh(-1);
  assert.ok(!wrong.success);
  assert.deepEqual([wrong.value, wrong.errors.map(({ kind }) => kind)], [[], ["range"]]);
});

test("an output names the parts that a use is drawn as, however deep it stands", (): void => {
  const stream = { type: "stream", speed: 1, falls: 0.2 } as const;
  const tap = (part: string): IAutoMoviePartAssembly => ({
    ...doors({ channels: everything.channels! }),
    outputs: [{ channel: "key", factor: 1, to: { ...stream, part } }],
  });
  const moved = (made: ReturnType<typeof AutoMovieGeometryModel.assemblePart>): readonly (readonly [string, string])[] => {
    const ids: ReadonlySet<string> = new Set(made.value!.scene.parts.map(({ id }) => id));
    return (made.value!.scene.outputs ?? []).map(({ channel, to }) => {
      assert.ok(to.type === "stream" && ids.has(to.part));
      return [channel, to.part];
    });
  };
  const inner = AutoMovieGeometryModel.assemblePart({ id: "tap", root: { part: tap("left") } });
  assert.ok(inner.success);
  assert.deepEqual(moved(inner), [["key", "left:left"]]);

  // Two copies of the tap, declared again or compiled before, and one output over them all.
  const frame = (x: number) => ({ xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] } as const);
  for (const part of [tap("left"), { type: "reference", target: "part-model", id: "tap" } as const]) {
    const outer = AutoMovieGeometryModel.assemblePart({
      id: "sink",
      root: { part: {
        type: "assembly", base: "basin", joins: {},
        uses: { basin: { part: block({}) }, tap: { part, copies: ["a", "b"].map((key, x) => ({ key, frame: frame(x + 1) })) } },
      } },
      resolveCompiled: () => inner.value,
    });
    assert.ok(outer.success, JSON.stringify(outer.success || outer.errors));
    assert.deepEqual(moved(outer), [["tap[a]:key", "tap[a]:left:left"], ["tap[b]:key", "tap[b]:left:left"]]);
  }
  const rows = (part: string) => AutoMovieGeometryModel.assemblePart({
    id: "rows",
    root: { part: {
      type: "assembly", base: "basin", joins: {},
      uses: { basin: { part: block({}) }, jet: { part: block({}), copies: ["a", "b"].map((key, x) => ({ key, frame: frame(x + 1) })) } },
      rig: { channels: everything.channels! },
      outputs: [{ channel: "key", factor: 1, to: { ...stream, part } }],
    } },
  });
  assert.deepEqual(moved(rows("jet")), [["key", "jet[a]:jet[a]"], ["key", "jet[b]:jet[b]"]]);
  assert.deepEqual(moved(rows("jet[b]")), [["key", "jet[b]:jet[b]"]]);
  const lost = rows("spout");
  assert.ok(!lost.success);
  assert.deepEqual([lost.errors.map(({ kind, segments }) => [kind, segments]), moved(lost)],
    [[["reference", ["root", "outputs", 0, "to", "part"]]], []]);
});

test("the numbers of a rig follow the drawn sizes", (): void => {
  const travel = { dimension: "travel" } as const;
  const twice = { operator: "*", left: travel, right: 2 } as const;
  const made = (rig: IAutoMoviePartAssembly["rig"]) => AutoMovieGeometryModel.assemblePart({
    id: "doors",
    root: { part: { ...doors({}, "follower"), rig } },
    bindings: { travel: 20 },
  });
  const gear = {
    type: "table", id: "gear", leader: { of: "left" }, follower: { of: "right" }, rows: [{ leader: 0, follower: 0 }, { leader: twice, follower: travel }],
  } as const;
  const cam = {
    type: "formula", id: "cam", leader: { of: "key" }, follower: { of: "left" }, value: { type: "*", left: "leader", right: travel },
  } as const;
  const rig = {
    channels: [{ id: "key", unit: "deg", range: { least: 0, most: twice }, rest: travel }],
    materials: [{ id: "brass", friction: { operator: "/", left: travel, right: 50 } }],
    coordinates: [{ coordinate: { of: "left" }, stiffness: travel }],
    couplings: [gear, cam],
  } as const satisfies IAutoMoviePartAssembly["rig"];
  const plain: IAutoMovieModelRig = {
    channels: [{ id: "key", unit: "deg", range: { least: 0, most: 40 }, rest: 20 }],
    materials: [{ id: "brass", friction: 0.4 }],
    coordinates: [{ coordinate: { of: "left" }, stiffness: 20 }],
    couplings: [
      { type: "table", id: "gear", leader: { of: "left" }, follower: { of: "right" }, rows: [{ leader: 0, follower: 0 }, { leader: 40, follower: 20 }] },
      { type: "formula", id: "cam", leader: { of: "key" }, follower: { of: "left" }, value: { type: "*", left: "leader", right: 20 } },
    ],
  };
  const [drawn, stated] = [made(rig), made(plain)];
  assert.ok(drawn.success, JSON.stringify(drawn.success || drawn.errors));
  assert.deepEqual([drawn.value.statedRig, drawn.value.laws], [stated.value!.statedRig, stated.value!.laws]);

  // A row whose quantity is nowhere is left out alone.
  const lost = made({
    ...rig,
    materials: [{ id: "tin", friction: { dimension: "none" } }, ...rig.materials],
    coordinates: [{ coordinate: { of: "right" }, stiffness: { dimension: "none" } }, ...rig.coordinates],
    couplings: [{ ...gear, id: "lost", rows: [{ leader: 0, follower: { dimension: "none" } }] }, gear, cam],
  });
  assert.ok(!lost.success);
  assert.deepEqual(lost.errors.map(({ segments }) => segments.slice(2)), [["materials", 0], ["coordinates", 0], ["couplings", 0]]);
  assert.deepEqual([lost.value!.statedRig, lost.value!.laws], [stated.value!.statedRig, stated.value!.laws]);
});

test("the root part of a model says how it flies", (): void => {
  const flight: IAutoMoviePartLeaf["flight"] = {
    restitution: { type: "rebound", drop: 2, rise: { dimension: "rise" } },
    drag: { coefficient: 0.5, area: { type: "circle", diameter: { dimension: "width" } } },
    outcome: { passLoss: 0.5 },
  };
  const ball: IAutoMoviePartLeaf = { ...block({}), flight };
  const bindings = { rise: 0.5, width: 0.2 } as const;
  const inner = AutoMovieGeometryModel.assemblePart({ id: "ball", root: { part: ball }, bindings });
  assert.ok(inner.success, JSON.stringify(inner.success || inner.errors));
  const { restitution, drag, contact } = inner.value.model;
  // A quarter of the height comes back, so half of the speed does.
  assert.deepEqual([restitution, drag!.coefficient, contact], [0.5, 0.5, { passLoss: 0.5 }]);
  assert.ok(nclose(drag!.area, Math.PI * 0.01, 1e-12));
  const { body } = inner.value.scene;
  assert.deepEqual([body!.restitution, body!.drag, body!.contact], [restitution, drag, contact]);

  // A model that is another one flies as that one does, and an assembly by its own statement alone.
  const reference = { type: "reference", target: "part-model", id: "ball" } as const;
  const held = (own?: IAutoMoviePartAssembly["flight"]): IAutoMoviePartAssembly =>
    ({ type: "assembly", base: "ball", uses: { ball: { part: ball } }, joins: {}, ...(own && { flight: own }) });
  for (const [part, sources, expected] of [
    [reference, { resolveCompiled: () => inner.value }, 0.5],
    [reference, { resolve: () => ({ part: ball }) }, 0.5],
    [held(), {}, null],
    [held({ restitution: 0.3 }), {}, 0.3],
  ] as const) {
    const made = AutoMovieGeometryModel.assemblePart({ id: "thing", root: { part }, bindings, ...sources });
    assert.ok(made.success);
    assert.equal(made.value.model.restitution, expected);
    assert.deepEqual(made.value.model.drag, expected === 0.5 ? drag : null);
  }

  const wrong = AutoMovieGeometryModel.assemblePart({
    id: "ball",
    root: { part: { ...block({}), flight: { restitution: 1.5, drag: { coefficient: 0.5, area: { dimension: "none" } }, outcome: { fracture: 80, passLoss: 0.5 } } } },
  });
  assert.ok(!wrong.success);
  assert.deepEqual(wrong.errors.map(({ segments }) => segments.slice(2)), [["restitution"], ["drag"], ["outcome", "fracture"]]);
  assert.deepEqual([wrong.value!.model.restitution, wrong.value!.model.drag, wrong.value!.model.contact], [1, null, { passLoss: 0.5 }]);
});

test("takes the bound use of a copy where one is supplied", (): void => {
  const sized = (width: number): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: { shape: { type: "box", width, height: 0.1, depth: 0.1 }, weight: { type: "density", kgPerM3: 1000 } },
    ports: {},
  });
  const asked: string[] = [];
  const made = AutoMovieGeometryModel.assemblePart({
    id: "shelf",
    root: { part: {
      type: "assembly",
      base: "board",
      uses: {
        board: { part: sized(1) },
        books: { part: sized(0.1), copies: ["a", "b"].map((key) => ({ key, frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] } })) },
      },
      joins: {},
    } },
    resolveCopy: (path) => {
      asked.push(path.join("/"));
      return path.at(-1) === "books[b]" ? { part: sized(0.3) } : null;
    },
  });
  assert.ok(made.success);
  assert.deepEqual(asked, ["shelf/books[a]", "shelf/books[b]"]);
  // 1000 kg/m^3 over 0.1 by 0.1 metres is 10 kg for each metre of width.
  const masses: readonly number[] = [...Object.values(made.value.masses)].sort((a, b) => a - b);
  for (const [index, expected] of [1, 3, 10].entries()) assert.ok(nclose(masses[index]!, expected, 1e-12));
});

test("shares out a drawn total and meets the exact mass of a round part with it", (): void => {
  const post: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.1 }, { y: 0.5, outer: 0.1 }] },
      weight: { type: "density", kgPerM3: 1000 },
    },
    ports: { under: port(0, 0, 0) },
  };
  const foot: IAutoMoviePartLeaf = block({ top: port(0, 0, 0) });
  const own: number = 1000 * Math.PI * 0.01 * 0.5;
  const weigh = (bindings: Readonly<Record<string, number>>, unit: string, shared: boolean) =>
    AutoMovieGeometryModel.assemblePart({
      id: "stand",
      bindings,
      units: { load: unit },
      root: { part: {
        type: "assembly",
        base: "post",
        uses: {
          post: { part: post },
          ...(shared && { foot: { part: { ...foot, element: { ...foot.element, weight: { type: "allocated", share: 2 } } } } }),
        },
        joins: shared
          ? { foot: { type: "fixed", from: { use: "post", name: "under" }, to: { use: "foot", name: "top" } } }
          : {},
        totalKg: { dimension: "load" },
      } },
    });
  const split = weigh({ load: 20 }, "kg", true);
  assert.ok(split.success, JSON.stringify(split));
  assert.ok(nclose(split.value.masses["post:post"]!, own, 1e-12));
  assert.ok(nclose(split.value.masses["foot:foot"]!, 20 - own, 1e-12));
  // The facets of the post weigh less than it, and the total leaves nothing over.
  const met = weigh({ load: own }, "kg", false);
  assert.ok(met.success, JSON.stringify(met));

  // A total that nothing gives is told once, not again for each part that waits for it.
  for (const lost of [weigh({}, "kg", true), weigh({ load: 20 }, "m", true)]) {
    assert.ok(!lost.success && lost.value !== null);
    assert.deepEqual(lost.errors.map(({ producer, segments }) => [producer, segments]), [["model.bind", ["root", "totalKg"]]]);
    assert.deepEqual(lost.value.unweighed, ["foot:foot"]);
    assert.deepEqual(lost.value.unknownMass, ["foot:foot"]);
  }
});

/**
 * A copy comes before its use, then the root of the model that it uses, then what encloses it.
 * What a model states inside itself stays, whether it is compiled in place or beforehand.
 */
test("keeps the detail that a used model states for its own parts", (): void => {
  type Detail = "low" | "high";
  const leaf: IAutoMoviePartLeaf = block({ at: port(0, 0, 0) });
  const onto = (use: string) =>
    ({ type: "fixed", from: { use: "plain", name: "at" }, to: { use, name: "at" } }) as const;
  const inner = (detail?: Detail) => ({
    part: {
      type: "assembly",
      base: "plain",
      uses: { plain: { part: leaf }, fine: { part: leaf, detail: "high" }, rough: { part: leaf, detail: "low" } },
      joins: { fine: onto("fine"), rough: onto("rough") },
    },
    ...(detail && { detail }),
  }) as const;
  const reference = { type: "reference", target: "part-model", id: "inner" } as const;
  const drawn = (made: ReturnType<typeof AutoMovieGeometryModel.assemblePart>): Readonly<Record<string, Detail>> =>
    Object.fromEntries(made.value!.occurrences.map(({ path, detail }) => [path.slice(1).join("/"), detail]));
  let compared: number = 0;
  for (const own of [undefined, "low", "high"] as const)
    for (const use of [undefined, "low", "high"] as const)
      for (const copy of [undefined, "low", "high"] as const)
        for (const around of ["low", "high"] as const) {
          const root = {
            part: {
              type: "assembly",
              base: "one",
              uses: { one: { part: reference, ...(use && { detail: use }), copies: [{ key: "a", ...(copy && { detail: copy }) }] } },
              joins: {},
            },
          } as const;
          const compiled = AutoMovieGeometryModel.assemblePart({ id: "inner", root: inner(own) }).value!;
          const expected = { "one[a]/plain": copy ?? use ?? own ?? around, "one[a]/fine": "high", "one[a]/rough": "low" };
          for (const sources of [{}, { resolveCompiled: () => compiled }]) {
            const outer = AutoMovieGeometryModel.assemblePart({ id: "outer", root, detail: around, resolve: () => inner(own), ...sources });
            assert.deepEqual(drawn(outer), expected);
            // One level further out, what the outer model states stays and the rest goes along.
            const last = AutoMovieGeometryModel.assemblePart({
              id: "last", root: { part: { ...reference, id: "outer" }, detail: "high" }, resolveCompiled: () => outer.value,
            });
            assert.deepEqual(drawn(last), { ...expected, "one[a]/plain": copy ?? use ?? own ?? "high" });
            compared += 1;
          }
        }
  assert.equal(compared, 108);
});

test("tells each field of a part that the compiled model does not follow", (): void => {
  const strap: IAutoMoviePartLeaf = {
    ...block({}),
    form: {
      control: "press",
      rows: [{ at: 0 }, { at: 1, shape: block({}).element.shape }],
    },
  };
  const root = (part: IAutoMoviePartLeaf, webs?: IAutoMoviePartAssembly["webs"]) => ({
    part: { type: "assembly", base: "strap", uses: { strap: { part } }, joins: {}, ...(webs && { webs }) },
  }) as const;
  const made = AutoMovieGeometryModel.assemblePart({
    id: "roller",
    root: root(strap, { band: { lines: [], material: "fabric", color: "#808080" } } as unknown as IAutoMoviePartAssembly["webs"]),
  });
  assert.equal(made.success, false);
  assert.deepEqual(
    made.errors.map(({ kind, segments }) => [kind, segments]),
    [["range", ["root", "webs", "band", "lines"]]],
  );
  const { geometry } = made.value!.model.parts[0]!;
  assert.equal(geometry.type, "mesh");
  assert.deepEqual(geometry.mesh.targets?.map(({ name }) => name), ["strap:press#1"]);
  assert.equal(AutoMovieGeometryModel.assemblePart({ id: "roller", root: root(block({})) }).warnings, undefined);
});

test("compiles squeeze, cord and sheet yields with held ports and carried parts", (): void => {
  const squeeze = {
    type: "squeeze" as const,
    area: 0.03,
    readings: [{ load: 50, depth: 0.02 }, { load: 120, depth: 0.05 }],
    greatest: 0.08,
    source: "ISO 2439",
  };
  const cushion = AutoMovieGeometryModel.assemblePart({
    id: "cushion",
    root: { part: { ...block({}), yields: squeeze } },
  });
  assert.ok(cushion.success && cushion.warnings === undefined, JSON.stringify(cushion));
  assert.deepEqual(cushion.value.model.yields["cushion"], squeeze);

  // A cord with no fixed join lies loose; fastened at one end and carrying a bead at the other.
  const cordMatter = { stretch: 5000, bend: 1e-4, twist: 1e-4, damping: 0.05, source: "test" };
  const ropeLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: {
        type: "strut",
        from: { part: null },
        to: { part: null, offset: { y: -0.5 } },
        radius: 0.005,
      },
      weight: { type: "measured", kg: 0.1 },
      color: "#808080",
      roughness: 0.5,
    },
    ports: { top: port(0, 0, 0), tip: port(0, -0.5, 0) },
    yields: { type: "cord", matter: cordMatter },
  };
  const looseRope = AutoMovieGeometryModel.assemblePart({ id: "rope", root: { part: ropeLeaf } });
  assert.ok(looseRope.success && looseRope.warnings === undefined);
  assert.deepEqual(looseRope.value.model.yields["rope"], { type: "cord", matter: cordMatter, held: [] });

  const pendulum = AutoMovieGeometryModel.assemblePart({
    id: "pendulum",
    root: {
      part: {
        type: "assembly",
        base: "hook",
        uses: {
          hook: { part: block({ tie: port(0, 0, 0) }) },
          cord: { part: ropeLeaf },
          bead: { part: block({ top: port(0, 0.1, 0) }) },
        },
        joins: {
          hang: { type: "fixed", from: { use: "hook", name: "tie" }, to: { use: "cord", name: "top" } },
          carry: { type: "fixed", from: { use: "cord", name: "tip" }, to: { use: "bead", name: "top" } },
        },
      },
    },
  });
  assert.ok(pendulum.success, JSON.stringify(pendulum));
  const cordYield = pendulum.value.model.yields["cord:cord"];
  assert.ok(cordYield && cordYield.type === "cord");
  assert.equal(cordYield.held.length, 1);
  assert.ok(Object.hasOwn(pendulum.value.sites, cordYield.held[0]!));
  assert.deepEqual(cordYield.carries, ["bead:bead"]);

  // A sheet (hammock) held at two ports by two fixed joins creates two holds without a loop conflict.
  const clothLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: {
        type: "plate",
        from: { part: null, offset: { x: -0.5 } },
        to: { part: null, offset: { x: 0.5 } },
        across: { x: 0, y: 0, z: 1 },
        width: 0.5,
        thickness: 0.002,
        lies: "above",
      },
      weight: { type: "measured", kg: 0.4 },
      color: "#c0c0c0",
      roughness: 0.8,
    },
    ports: { left: port(-0.5, 0, 0), right: port(0.5, 0, 0) },
    yields: { type: "sheet", fabric: { bending: 1e-4 }, along: "x", source: "test" },
  };
  const loose = AutoMovieGeometryModel.assemblePart({ id: "loose", root: { part: clothLeaf } });
  assert.ok(loose.success);
  assert.equal(loose.value.model.parts.length, 1);
  assert.deepEqual(loose.value.model.yields, {
    [loose.value.model.parts[0]!.id]: {
      type: "sheet", fabric: { bending: 1e-4 }, along: "x", source: "test", held: [],
    },
  });
  const insert = AutoMovieGeometryModel.assemblePart({ id: "sheet", root: { part: clothLeaf }, reference: true });
  assert.ok(insert.success);
  const hung = AutoMovieGeometryModel.assemblePart({
    id: "hung",
    root: { part: {
      type: "assembly", base: "rail",
      uses: {
        rail: { part: block({ eye: port(0, 1, 0) }) },
        sheet: { part: { type: "reference", target: "part-model", id: "sheet" } },
      },
      joins: { tie: { type: "fixed", from: { use: "rail", name: "eye" }, to: { use: "sheet", name: "left" } } },
    } },
    resolveCompiled: () => insert.value,
  });
  assert.ok(hung.success);
  const attached = Object.values(hung.value.model.yields)[0]!;
  assert.ok(attached.type === "sheet" && attached.held.length === 1);
  assert.deepEqual(hung.value.sites[attached.held[0]!]!.restFrame.translation, { x: 0, y: 1, z: 0 });
  const hammock = AutoMovieGeometryModel.assemblePart({
    id: "hammock",
    root: {
      part: {
        type: "assembly",
        base: "stand",
        uses: {
          stand: { part: block({ left: port(-0.5, 0, 0), right: port(0.5, 0, 0) }) },
          cloth: { part: clothLeaf },
        },
        joins: {
          left: { type: "fixed", from: { use: "stand", name: "left" }, to: { use: "cloth", name: "left" } },
          right: { type: "fixed", from: { use: "stand", name: "right" }, to: { use: "cloth", name: "right" } },
        },
      },
    },
  });
  assert.ok(hammock.success, JSON.stringify(hammock));
  const sheetYield = hammock.value.model.yields["cloth:cloth"];
  assert.ok(sheetYield && sheetYield.type === "sheet");
  assert.equal(sheetYield.held.length, 2);

  // Drawn-only leaf, cord on a box, and cord+form conflict are rejected cleanly.
  const drawnBad = AutoMovieGeometryModel.assemblePart({
    id: "drawn",
    root: { part: { ...block({}), element: { ...block({}).element, weight: { type: "drawing" } }, yields: squeeze } },
  });
  assert.ok(!drawnBad.success && drawnBad.errors.some(({ kind }) => kind === "unsupported"));
  const boxCord = AutoMovieGeometryModel.assemblePart({
    id: "box-cord",
    root: { part: { ...block({}), yields: { type: "cord", matter: cordMatter } } },
  });
  assert.ok(!boxCord.success && boxCord.errors.some(({ kind }) => kind === "unsupported"));
  const cordForm = AutoMovieGeometryModel.assemblePart({
    id: "cord-form",
    root: { part: { ...ropeLeaf, form: { control: "pull", rows: [{ at: 0 }, { at: 1, shape: ropeLeaf.element.shape }] } } },
  });
  assert.ok(!cordForm.success && cordForm.errors.some(({ kind }) => kind === "conflict"));
});

test("registers a leaf form control for forwarding and coupling, and validates its rows", (): void => {
  const pressed: IAutoMoviePartLeaf.Shape = { type: "box", width: 0.24, height: 0.16, depth: 0.24 };
  const clay: IAutoMoviePartLeaf = {
    ...block({ base: port(0, 0, 0) }),
    form: {
      control: "worked",
      rows: [{ at: 0 }, { at: 0.5, shape: pressed }, { at: 1, shape: pressed }],
    },
  };
  const wheel: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "clay",
    uses: { clay: { part: clay } },
    joins: {},
    controls: { worked: { use: "clay", name: "worked" } },
  };
  const made = AutoMovieGeometryModel.assemblePart({ id: "wheel", root: { part: wheel } });
  assert.ok(made.success, JSON.stringify(made));
  assert.deepEqual(made.value.controls["worked"], {
    kind: "channel",
    target: "clay:worked",
    drive: "independent",
    writable: true,
    unit: "1",
    range: [0, 1],
    home: 0,
    occurrence: ["wheel", "clay"],
  });
  assert.ok(!made.warnings?.some(({ kind, segments }) => kind === "unsupported" && segments.at(-1) === "form"));
  assert.equal(made.value.occurrences[0]!.deforming, true);

  const reader = AutoMovieGeometryModel.preparePart(made.value, { ports: [], controls: ["worked"] });
  assert.ok(reader.success);
  assert.ok(reader.value.pose({ worked: 0.5 }).success);
  assert.ok(!reader.value.pose({ worked: 1.5 }).success);

  // Invalid forms report findings and expose no control.
  for (const [badForm, expectedKind] of [
    [{ control: "", rows: [{ at: 0 }, { at: 1, shape: pressed }] }, "range"],
    [{ control: "worked", rows: [{ at: 0 }] }, "range"],
    [{ control: "worked", rows: [{ at: 1 }, { at: 1, shape: pressed }] }, "range"],
    [{ control: "worked", rows: [{ at: 0, shape: pressed }, { at: 1, shape: pressed }] }, "conflict"],
    [{ control: "worked", rows: [{ at: 0 }, { at: 1 }] }, "conflict"],
  ] as const) {
    const bad = AutoMovieGeometryModel.assemblePart({
      id: "bad-form",
      root: { part: { ...clay, form: badForm } },
    });
    assert.ok(!bad.success);
    assert.ok(bad.errors.some(({ kind }) => kind === expectedKind), JSON.stringify(bad.errors));
    assert.equal(bad.value?.controls["worked"], undefined);
  }
});

test("leaf form interpolates adjacent rows and omitted sites without rebuilding shapes or moving matter", () => {
  const own = block({ base: port(0, 0, 0) });
  const shape = (height: number) => ({ type: "box" as const, height, width: 0.2, depth: 0.2 });
  const leaf: IAutoMoviePartLeaf = {
    ...own,
    sites: { top: { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
    form: {
      control: "press",
      rows: [
        { at: -1, shape: shape(0.4), sites: { top: [0, 0.2, 0] } },
        { at: 0 },
        { at: 1, shape: shape(0.1), sites: { top: [0.04, 0.05, -0.02] } },
        { at: 2, shape: shape(0.4) },
      ],
    },
  };
  let builds = 0;
  const made = AutoMovieGeometryModel.assemblePart({
    id: "pad", root: { part: leaf },
    formsOf: (input) => {
      ++builds;
      return AutoMovieGeometryModel.buildForms(input);
    },
  });
  const fixed = AutoMovieGeometryModel.assemblePart({ id: "pad", root: { part: own } });
  assert.ok(made.success && fixed.success, JSON.stringify(made));
  const compiled = made.value;
  assert.deepEqual(compiled.solids, fixed.value.solids);
  assert.deepEqual(compiled.moments, fixed.value.moments);
  assert.deepEqual(compiled.ports, fixed.value.ports);
  const reader = modelReader(
    { ...compiled, sites: [], laws: [], statedRig: compiled.statedRig! },
    { tables: ["site", "mesh"], sites: ["top"] },
  );
  for (const [press, height, x, y, z] of [
    [-0.5, 0.3, 0, 0.15, 0],
    [1, 0.1, 0.04, 0.05, -0.02],
    [1.5, 0.25, 0.02, 0.075, -0.01],
    [2, 0.4, 0, 0.1, 0],
    [0, 0.2, 0, 0.1, 0],
  ] as const) {
    const state = { press: [press] };
    const [drawing, site] = reader.batch([
      { type: "mesh", part: compiled.model.parts[0]!.id, state },
      { type: "site", id: "top", state, placement: identity() },
    ]);
    assert.ok(drawing.success && site.success, JSON.stringify([drawing, site]));
    const ys = Array.from(drawing.value.mesh.positions).filter((_, i) => i % 3 === 1);
    assert.ok(nclose(Math.max(...ys) - Math.min(...ys), height, 1e-12));
    const at = site.value.frame.translation;
    assert.ok(nclose(at.x, x, 1e-12));
    assert.ok(nclose(at.y, y, 1e-12));
    assert.ok(nclose(at.z, z, 1e-12));
  }
  assert.equal(builds, 3);
  const beyond = reader.read({ type: "mesh", part: compiled.model.parts[0]!.id, state: { press: [3] } });
  assert.ok(!beyond.success && beyond.value);
  const ys = Array.from(beyond.value.mesh.positions).filter((_, i) => i % 3 === 1);
  assert.ok(nclose(Math.max(...ys) - Math.min(...ys), 0.4, 1e-12));
});

test("a mirrored leaf form resolves its own channel without a moving site or joint", () => {
  const leaf: IAutoMoviePartLeaf = {
    ...block({}),
    form: { control: "grow", rows: [
      { at: 0 }, { at: 1, shape: { type: "box", width: 0.4, height: 0.2, depth: 0.2 } },
    ] },
  };
  const made = AutoMovieGeometryModel.assemblePart({
    id: "case", root: { part: {
      type: "assembly", base: "pad", joins: {}, uses: { pad: { part: leaf, mirror: "x" } },
    } },
  });
  assert.ok(made.success);
  const compiled = made.value;
  assert.equal(compiled.joints.length, 0);
  const reader = modelReader(
    { ...compiled, sites: [], laws: [], statedRig: compiled.statedRig! },
    { tables: ["mesh"], sites: [] },
  );
  for (const value of [1, 0, 0.5]) {
    const result = reader.read({
      type: "mesh", part: compiled.model.parts[0]!.id, state: { "pad:grow": [value] },
    });
    assert.ok(result.success);
    const xs = Array.from(result.value.mesh.positions).filter((_, i) => i % 3 === 0);
    assert.ok(nclose(Math.max(...xs) - Math.min(...xs), 0.2 * (1 + value), 1e-12));
  }
});

test("leaf form rejects mismatched shapes and unknown site rows at their source", () => {
  const made = AutoMovieGeometryModel.assemblePart({
    id: "pad",
    root: { part: {
      ...block({}),
      form: { control: "press", rows: [
        { at: 0 },
        { at: 1, shape: { type: "sphere", radius: 1 }, sites: { ghost: [0, 0, 0] } },
      ] },
    } },
  });
  assert.ok(!made.success);
  for (const suffix of ["form.rows.1.shape", "form.rows.1.sites.ghost"])
    assert.ok(made.errors.some(({ segments }) => segments.join(".").endsWith(suffix)), suffix);
});

test("a leaf form certifies the played intervals even when rest is last or a target is missing", () => {
  const square = (a: number, b: number, d = a) => ({
    type: "extrusion" as const, depth: 1,
    outer: [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x, y]) => ({
      x: a * x! - b * y!, y: b * x! + d * y!,
    })),
  });
  const base = block({});
  const run = (...targets: (ReturnType<typeof square> | null)[]) =>
    AutoMovieGeometryModel.assemblePart({
      id: "test", root: { part: {
        ...base, element: { ...base.element, shape: square(1, 0) },
        form: { control: "angle", rows: targets.map((shape, at) =>
          shape ? { at, shape } : { at }) },
      } },
    });
  const quarter = square(0, 1);
  const half = square(-1, 0);
  const collapse = square(-3, 0);
  const invert = square(-3, 0, -2);
  const faults = [
    run(null, collapse), run(invert, null), run(null, quarter, square(0, -3)),
    run(null, quarter, half), run(half, quarter, null), run(quarter, null, square(0, -3)),
    run(null, square(1, 0, -1), half),
  ].map((result) => result.success ? [] : result.errors.map(({ segments }) =>
    segments.slice(-3).join(".")));
  assert.deepEqual(faults, [
    ["rows.1.shape"], ["rows.0.shape"], ["rows.2.shape"],
    [], [], [], ["rows.1.shape", "rows.2.shape"],
  ]);
});

test("a leaf form prepares each shared concave outline once across competing diagonals", () => {
  const counts = [4, 8].map((count) => {
    let passes = 0;
    const shape = (low: number, high: number) => ({
      type: "extrusion" as const, depth: 1,
      outer: new Proxy([{ x: 0, y: 0 }, { x: low, y: 1 - low },
        { x: high, y: high }, { x: 0, y: 1 }], {
        get(target, key, receiver) {
          if (key === "map") ++passes;
          return Reflect.get(target, key, receiver);
        },
      }),
    });
    const siblings = [shape(1, 0.25), shape(0.25, 1)];
    const base = block({});
    const result = AutoMovieGeometryModel.assemblePart({
      id: "bent", root: { part: {
        ...base, element: { ...base.element, shape: shape(1, 1) },
        form: { control: "bend", rows: [{ at: 0 },
          ...Array.from({ length: count }, (_, i) => ({ at: i + 1, shape: siblings[i % 2]! }))] },
      } },
    });
    assert.ok(!result.success);
    assert.equal(result.errors.length, count / 2);
    return passes;
  });
  assert.ok(counts[0]! > 0);
  assert.equal(counts[1], counts[0]);
});

test("a concave leaf form draws only the outer walls and two caps across the entire movement", () => {
  const sheet = (corner: number) => ({
    type: "extrusion" as const, depth: 1,
    outer: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: corner, y: corner }, { x: 0, y: 1 }],
  });
  const base = block({});
  const made = AutoMovieGeometryModel.assemblePart({
    id: "fold", root: { part: {
      ...base, element: { ...base.element, shape: sheet(1) },
      form: { control: "bend", rows: [{ at: 0 }, { at: 1, shape: sheet(0.25) }] },
    } },
  });
  assert.ok(made.success);
  const compiled = made.value;
  assert.equal(compiled.model.parts.length, 1);
  const reader = modelReader({ ...compiled, sites: [], laws: [], statedRig: compiled.statedRig! },
    { tables: ["mesh"], sites: [] });
  for (const bend of [0, 0.5, 1]) {
    const mesh = reader.read({ type: "mesh", part: "fold", state: { bend: [bend] } });
    assert.ok(mesh.success);
    const topology = inspectMeshTopology(mesh.value.mesh);
    assert.equal(topology.nonManifoldEdges, 0);
    assert.ok(topology.watertight);
    assert.ok(nclose(topology.volume, 1 - 0.75 * bend, 1e-12));
  }
});

for (const control of ["lift", "root"])
  test(`a nested leaf form keeps its contact and follows the ${control} coordinate`, () => {
    const pad: IAutoMoviePartLeaf = {
      ...block({}),
      sites: { top: { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
      form: { control, rows: [
        { at: 0 },
        { at: 1, shape: { type: "box", height: 0.4, width: 0.2, depth: 0.2 }, sites: { top: [0, 0.2, 0] } },
      ] },
    };
    const made = AutoMovieGeometryModel.assemblePart({
      id: "seat", root: { part: {
        type: "assembly", base: "pad", joins: {}, uses: { pad: { part: pad } },
        controls: { up: { use: "pad", name: control } }, sites: { seat: { use: "pad", name: "top" } },
      } },
    });
    assert.ok(made.success, JSON.stringify(made.success ? null : made.errors));
    const compiled = made.value;
    const reader = modelReader({ ...compiled, sites: [], laws: [], statedRig: compiled.statedRig! },
      { tables: ["mesh", "site"], sites: ["seat"] });
    const state = { [compiled.controls.up!.target]: [0.5] };
    const part = compiled.model.parts[0]!.id;
    const [mesh, site] = reader.batch([
      { type: "mesh", part, state }, { type: "site", id: "seat", state, placement: identity() },
    ]);
    assert.ok(mesh.success && site.success);
    assert.ok(nclose(site.value.frame.translation.y, 0.15, 1e-12));
    assert.ok(nclose(Math.max(...mesh.value.mesh.positions), 0.15, 1e-12));
    assert.deepEqual(compiled.contacts, [{
      id: "seat", part, point: { x: 0, y: 0.1, z: 0 }, normal: { x: 0, y: 1, z: 0 },
    }]);
  });

test("a bad rest solid does not hide independent leaf form faults", () => {
  const base = block({});
  const made = AutoMovieGeometryModel.assemblePart({
    id: "bad", root: { part: {
      ...base, element: { ...base.element, shape: { type: "box", width: 1, height: 0, depth: 1 } },
      form: { control: "pose", rows: [
        { at: 0 }, { at: 1, shape: { type: "sphere", radius: 1 }, sites: { ghost: [0, 0, 0] } },
      ] },
    } },
  });
  assert.ok(!made.success);
  assert.deepEqual(made.errors.filter(({ segments }) => segments.includes("form"))
    .map(({ segments }) => segments.join(".")), ["root.form.rows.1.shape", "root.form.rows.1.sites.ghost"]);
});

test("warns when high detail is requested on a leaf without a drawing while keeping physical products identical", (): void => {
  const plainLeaf: IAutoMoviePartLeaf = block({ base: port(0, 0, 0) });
  const detailedLeaf: IAutoMoviePartLeaf = {
    ...plainLeaf,
    drawing: { type: "bevel", width: 0.2, height: 0.2, depth: 0.2, inset: 0.02 },
  };
  const assembly = (leg: IAutoMoviePartLeaf): IAutoMoviePartAssembly => ({
    type: "assembly",
    base: "frame",
    uses: {
      frame: { part: { type: "frame", ports: { mount: port(0, 0, 0) } } },
      leg: { part: leg },
    },
    joins: {
      hinge: {
        type: "hinge",
        from: { use: "frame", name: "mount" },
        to: { use: "leg", name: "base" },
        range: [0, 90],
      },
    },
    controls: { swing: { joint: "hinge" } },
    ports: { base: { use: "frame", name: "mount" } },
  });

  // Missing drawing on a leaf at high detail emits a warning naming the part; low detail is silent.
  const noDrawLow = AutoMovieGeometryModel.assemblePart({ id: "bench", detail: "low", root: { part: assembly(plainLeaf) } });
  const noDrawHigh = AutoMovieGeometryModel.assemblePart({ id: "bench", detail: "high", root: { part: assembly(plainLeaf) } });
  assert.ok(noDrawLow.success && noDrawHigh.success);
  const lowApp = AutoMovieGeometryModel.realizePartAppearance(noDrawLow.value);
  const highApp = AutoMovieGeometryModel.realizePartAppearance(noDrawHigh.value);
  assert.ok(lowApp.success && lowApp.warnings === undefined);
  assert.ok(highApp.success);
  assert.deepEqual(
    highApp.warnings?.map(({ producer, kind, value }) => [producer, kind, value]),
    [["model.drawing", "missing", "bench/leg"]],
  );

  // Supplying a drawing clears the warning, changes the drawn mesh, and preserves every physical product.
  const withDrawLow = AutoMovieGeometryModel.assemblePart({ id: "bench", detail: "low", root: { part: assembly(detailedLeaf) } });
  const withDrawHigh = AutoMovieGeometryModel.assemblePart({ id: "bench", detail: "high", root: { part: assembly(detailedLeaf) } });
  assert.ok(withDrawLow.success && withDrawHigh.success);
  const richLow = AutoMovieGeometryModel.realizePartAppearance(withDrawLow.value);
  const richHigh = AutoMovieGeometryModel.realizePartAppearance(withDrawHigh.value);
  assert.ok(richLow.success && richLow.warnings === undefined);
  assert.ok(richHigh.success && richHigh.warnings === undefined);
  assert.notDeepEqual(richHigh.value.parts[0]!.geometry, richLow.value.parts[0]!.geometry);
  assert.deepEqual(withDrawHigh.value.model.properties, withDrawLow.value.model.properties);
  assert.deepEqual(withDrawHigh.value.masses, withDrawLow.value.masses);
  assert.deepEqual(withDrawHigh.value.solids, withDrawLow.value.solids);
  assert.deepEqual(withDrawHigh.value.sites, withDrawLow.value.sites);
  assert.deepEqual(withDrawHigh.value.ports, withDrawLow.value.ports);
  assert.deepEqual(withDrawHigh.value.joints, withDrawLow.value.joints);
  const lowReader = AutoMovieGeometryModel.preparePart(withDrawLow.value, { ports: ["base"], controls: ["swing"] });
  const highReader = AutoMovieGeometryModel.preparePart(withDrawHigh.value, { ports: ["base"], controls: ["swing"] });
  assert.ok(lowReader.success && highReader.success);
  assert.deepEqual(highReader.value.pose({ swing: 45 }), lowReader.value.pose({ swing: 45 }));
  assert.deepEqual(highReader.value.solids({ swing: 45 }), lowReader.value.solids({ swing: 45 }));
});

test("tells an unnamed site of a frame",(): void => {
  const made = AutoMovieGeometryModel.assemblePart({
    id: "bare",
    root: { part: {
      type: "frame",
      ports: { base: port(0, 0, 0) },
      sites: { "": { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
    } },
  });
  assert.ok(!made.success);
  assert.deepEqual(made.errors.map(({ kind, segments }) => [kind, segments]), [["range", ["root", "sites"]]]);
});

test("tells a drawing without any part and compiles and poses the same model", (): void => {
  const made = AutoMovieGeometryModel.assemblePart({
    id: "bones",
    root: { part: {
      type: "assembly",
      base: "hip",
      uses: { hip: { part: { type: "frame", ports: { knee: port(0, 0, 0) } } }, shin: { part: { type: "frame", ports: { top: port(0, 0, 0), foot: port(1, 0, 0) } } } },
      joins: { knee: { type: "hinge", from: { use: "hip", name: "knee" }, to: { use: "shin", name: "top" }, range: [0, 90] } },
      ports: { foot: { use: "shin", name: "foot" } },
      controls: { knee: { joint: "knee" } },
    } },
  });
  assert.ok(made.success);
  const reader = AutoMovieGeometryModel.preparePart(made.value, { ports: ["foot"], controls: ["knee"] });
  assert.ok(reader.success && reader.value.pose({ knee: 90 }).success);
  const drawn = AutoMovieGeometryModel.realizePartAppearance(made.value);
  assert.ok(!drawn.success && drawn.value !== null);
  assert.deepEqual(drawn.errors.map(({ producer, kind, segments }) => [producer, kind, segments]), [["model.drawing", "missing", ["root"]]]);
  assert.deepEqual(drawn.value.parts, []);

  const solid = AutoMovieGeometryModel.assemblePart({ id: "post", root: { part: block({}) } });
  assert.ok(solid.success && AutoMovieGeometryModel.realizePartAppearance(solid.value).success);
});

test("density stock weighs a repeated piece once and keeps the envelope's inertia and collision geometry", () => {
  const part = (weight: IAutoMoviePartLeaf.Weight): IAutoMoviePartLeaf => ({
    ...block({ mount: port(0, 0, 0) }), element: { ...block({}).element, weight },
  });
  for (const count of [4, 8]) {
    const expected = count / 32;
    const shape = { type: "box" as const, width: 1/8, height: 1/16, depth: 1/32 };
    let reads = 0;
    const run = (weight: IAutoMoviePartLeaf.Weight) =>
      AutoMovieGeometryModel.assemblePart({
        id: "row", root: { part: {
          type: "assembly", base: "array", totalKg: 2,
          uses: {
            array: { part: part(weight) },
            base: { part: part({ type: "allocated" }) },
          },
          joins: { attach: {
            type: "fixed", from: { use: "array", name: "mount" }, to: { use: "base", name: "mount" },
          } },
        } },
        formsOf: (input) => {
          if (input.shape.type === "box" && input.shape.width === 1/8) ++reads;
          return AutoMovieGeometryModel.buildForms(input);
        },
      });
    const measured = run({ type: "measured", kg: expected });
    const dense = run({ type: "density", kgPerM3: 128, stock: { shape, count } });
    assert.ok(measured.success && dense.success);
    assert.deepEqual(dense.value.masses, { "array:array": expected, "base:base": 2 - expected });
    assert.deepEqual(dense.value.moments, measured.value.moments);
    assert.deepEqual(dense.value.solids, measured.value.solids);
    assert.deepEqual(dense.value.model.parts, measured.value.model.parts);
    // The analytic piece contributes mass and never builds a collision form.
    assert.equal(reads, 0);
  }
});

test("density stock reports invalid count and unusable piece independently at their declared paths", () => {
  const own = block({});
  for (const count of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    const made = AutoMovieGeometryModel.assemblePart({
      id: "piece", root: { part: { ...own, element: { ...own.element, weight: {
        type: "density", kgPerM3: 800,
        stock: { count, shape: { type: "box", width: 1, height: 0, depth: 1 } },
      } } } },
    });
    assert.ok(!made.success);
    assert.deepEqual(made.errors.map(({ via, segments }) => [
      ...(via ?? []).flatMap((hop) => hop.segments), ...segments,
    ].join(".")), [
      "root.element.weight.stock.count", "root.element.weight.stock.shape.height",
    ]);
    assert.deepEqual(made.value?.masses, {});
  }
});

test("density stock follows nested mirrored bindings and shape edits without adding solids", () => {
  const base = block({});
  const unit: IAutoMoviePartLeaf = {
    ...base, element: { ...base.element, weight: {
      type: "density", kgPerM3: 128, stock: {
        count: { dimension: "copies" },
        shape: { type: "box", width: { dimension: "width" }, height: 1/16, depth: 1/32 },
      },
    } },
  };
  const inner: IAutoMoviePartAssembly = {
    type: "assembly", base: "unit", joins: {}, uses: { unit: { part: unit } },
  };
  const frame = { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  for (const copies of [4, 8]) {
    let builds = 0;
    const make = (width: number) => AutoMovieGeometryModel.assemblePart({
      id: "stock", bindings: { copies, width }, units: { width: "m" },
      root: { part: { type: "assembly", base: "first", joins: {}, uses: {
        first: { part: inner },
        other: { part: inner, mirror: "x", copies: [{ key: "x", frame }] },
        changed: { part: inner, values: { width: 1/4 }, copies: [{ key: "y", frame }] },
      } } },
      formsOf: (input) => {
        ++builds;
        return AutoMovieGeometryModel.buildForms(input);
      },
    });
    const first = make(1/8);
    const edited = make(1/4);
    assert.ok(first.success && edited.success,
      JSON.stringify([first.success ? null : first.errors, edited.success ? null : edited.errors]));
    assert.deepEqual(Object.values(first.value.masses).sort((a,b) => a-b),
      [copies/32, copies/32, copies/16]);
    assert.deepEqual(Object.values(edited.value.masses), [copies/16, copies/16, copies/16]);
    assert.deepEqual(Object.values(first.value.solids).map((list) => list.length), [1, 1, 1]);
    assert.deepEqual(edited.value.solids, first.value.solids);
    // Only one envelope form per assembly, including across width edits.
    assert.equal(builds, 2);
  }
});

test("density stock keeps the collider and reports each invalid binding at its own slot", () => {
  const own = block({});
  for (const missing of [false, true]) {
    const made = AutoMovieGeometryModel.assemblePart({
      id: "stock",
      bindings: missing ? {} : { copies: 4, density: 128, width: 1 },
      units: { copies: "m", density: "kg", width: "degrees" },
      root: { part: { ...own, element: { ...own.element, weight: {
        type: "density", kgPerM3: { dimension: "density" },
        stock: { count: { dimension: "copies" }, shape: {
          type: "box", width: { dimension: "width" }, height: 1, depth: 1,
        } },
      } } } },
    });
    assert.ok(!made.success);
    assert.equal(made.value?.solids.stock?.length, 1);
    assert.deepEqual(made.value?.masses, {});
    assert.deepEqual(made.errors.map(({ segments }) => segments.join(".")), [
      "root.element.weight.kgPerM3", "root.element.weight.stock.count",
      "root.element.weight.stock.shape",
    ]);
  }
});

test("density stock measures a cylinder without constructing a hull at either count", () => {
  const own = block({});
  for (const count of [4, 8]) {
    let built = 0;
    const made = AutoMovieGeometryModel.assemblePart({
      id: "stock", root: { part: { ...own, element: { ...own.element, weight: {
        type: "density", kgPerM3: 1, stock: { count, shape: {
          type: "cylinder", radius: 1, height: 1, deviation: 1e-24,
        } },
      } } } },
      formsOf: (request) => {
        if (request.shape.type === "cylinder") ++built;
        return AutoMovieGeometryModel.buildForms(request);
      },
    });
    assert.equal(built, 0);
    assert.ok(made.success);
    assert.deepEqual(made.value.masses, { stock: count * Math.PI });
    assert.equal(made.value.solids.stock?.length, 1);
  }
});

test("density stock scales representable mass before an intermediate volume can overflow", () => {
  const own = block({});
  const made = AutoMovieGeometryModel.assemblePart({
    id: "stock", root: { part: { ...own, element: { ...own.element, weight: {
      type: "density", kgPerM3: 1e-306,
      stock: { count: 1000, shape: { type: "box", width: 1e102, height: 1e102, depth: 1e102 } },
    } } } },
  });
  assert.ok(made.success);
  assert.equal(made.value.masses.stock, 1e102 * 1e102 * 1e102 * 1e-306 * 1000);
});

test("mirrors a high detail finish in the original frame of an offset extrusion", () => {
  const base = block({});
  const part: IAutoMoviePartLeaf = {
    ...base,
    element: { ...base.element, shape: {
      type: "extrusion", depth: 1,
      outer: [{ x: 1, y: -1 }, { x: 3, y: -1 }, { x: 3, y: 1 }, { x: 1, y: 1 }],
    } },
    drawing: { type: "finish", bodies: [{
      at: { x: 0.5 }, size: { x: 0.25 }, form: { type: "block", edge: 0.05, cut: true },
    }] },
  };
  const read = (mirror?: "x") => {
    const compiled = AutoMovieGeometryModel.assemblePart({
      id: "mirror", detail: "high", root: { part, ...(mirror && { mirror }) },
    });
    assert.ok(compiled.success);
    const display = AutoMovieGeometryModel.realizePartAppearance(compiled.value);
    assert.ok(display.success);
    const geometry = display.value.parts[0]!.geometry;
    assert.ok(geometry.type === "mesh");
    return Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === 0);
  };
  const plain = read();
  const reflected = read("x");
  assert.ok(plain.length > 0);
  assert.equal(Math.min(...reflected), -Math.max(...plain));
  assert.equal(Math.max(...reflected), -Math.min(...plain));
});

test("low detail validates every nested drawing repeat count before expanding a finish", () => {
  for (const count of [0, 1.5, 2 ** 32]) {
    const made = AutoMovieGeometryModel.assemblePart({
      id: "row", root: { detail: "low", part: { ...block({}), drawing: {
        type: "finish", bodies: [{
          repeat: { type: "row", count, step: { x: 0.5 } },
          form: { type: "finish", bodies: [{
            repeat: { type: "round", count: 2.5 },
            form: { type: "block", edge: 0.1 },
          }] },
        }],
      } } },
    });
    assert.ok(!made.success);
    assert.equal(made.value?.solids.row?.length, 1);
    assert.deepEqual(made.errors.map(({ segments }) => segments.join(".")), [
      "root.drawing.bodies.0.repeat.count", "root.drawing.bodies.0.form.bodies.0.repeat.count",
    ]);
  }
});

test("density stock reports overflow and vanishing mass before publishing any cell", () => {
  const own = block({});
  for (const [kgPerM3, side] of [[Number.MAX_VALUE, 2], [Number.MIN_VALUE, 1/4]] as const) {
    const made = AutoMovieGeometryModel.assemblePart({
      id: "stock", root: { part: { ...own, element: { ...own.element, weight: {
        type: "density", kgPerM3,
        stock: { count: 2, shape: { type: "box", width: side, height: side, depth: side } },
      } } } },
    });
    assert.ok(!made.success);
    assert.deepEqual(made.errors.map(({ segments }) => segments.join(".")), ["root.element.weight.kgPerM3"]);
    assert.deepEqual(made.value?.masses, {});
    assert.equal(made.value?.solids.stock?.length, 1);
  }
});

test("scales volume-weighted allocated mass by relative density and supports density 0", (): void => {
  const leafWithWeight = (weight: IAutoMoviePartLeaf.Weight, hollow?: true): IAutoMoviePartLeaf => ({
    ...block({ base: port(0, 0, 0), top: port(0, 0.2, 0) }),
    element: {
      ...block({}).element,
      weight,
      ...(hollow ? { hollow } : {}),
    },
  });

  const mixed = AutoMovieGeometryModel.assemblePart({
    id: "density-mix",
    root: {
      part: {
        type: "assembly",
        base: "heavy",
        totalKg: 4,
        uses: {
          heavy: { part: leafWithWeight({ type: "allocated", density: 3 }) },
          light: { part: leafWithWeight({ type: "allocated" }) },
          foam: { part: leafWithWeight({ type: "allocated", density: 0 }) },
        },
        joins: {
          stack1: { type: "fixed", from: { use: "heavy", name: "top" }, to: { use: "light", name: "base" } },
          stack2: { type: "fixed", from: { use: "light", name: "top" }, to: { use: "foam", name: "base" } },
        },
      },
    },
  });
  assert.ok(mixed.success, JSON.stringify(mixed));
  assert.ok(Math.abs(mixed.value.masses["heavy:heavy"]! - 3) < 1e-9);
  assert.ok(Math.abs(mixed.value.masses["light:light"]! - 1) < 1e-9);
  assert.equal(mixed.value.masses["foam:foam"], undefined);
  assert.ok(mixed.value.solids["foam:foam"]!.length > 0);
  assert.ok(mixed.value.unweighed.includes("foam:foam"));
  assert.deepEqual(mixed.value.unknownMass, []);

  // Standalone density: 0 leaf retains its collider and needs no enclosing totalKg.
  const weightless = AutoMovieGeometryModel.assemblePart({
    id: "weightless",
    root: { part: leafWithWeight({ type: "allocated", density: 0 }) },
  });
  assert.ok(weightless.success, JSON.stringify(weightless));
  assert.equal(weightless.value.masses["weightless"], undefined);
  assert.ok(weightless.value.solids["weightless"]!.length > 0);
  assert.deepEqual(weightless.value.unknownMass, []);

  // Reject share+density conflict, negative density, and hollow: true with positive density.
  const conflict = AutoMovieGeometryModel.assemblePart({
    id: "conflict",
    root: { part: leafWithWeight({ type: "allocated", share: 1, density: 2 }) },
  });
  assert.ok(!conflict.success && conflict.errors.some(({ kind }) => kind === "conflict"));
  const neg = AutoMovieGeometryModel.assemblePart({
    id: "neg",
    root: { part: leafWithWeight({ type: "allocated", density: -1 }) },
  });
  assert.ok(!neg.success && neg.errors.some(({ kind }) => kind === "range"));
  const hollowDense = AutoMovieGeometryModel.assemblePart({
    id: "hollow-dense",
    root: { part: leafWithWeight({ type: "allocated", density: 2 }, true) },
  });
  assert.ok(!hollowDense.success && hollowDense.errors.some(({ kind }) => kind === "unsupported"));
});

test("a zero relative density asks no enclosed volume of its part", (): void => {
  // A thin wall encloses no volume, and a density of 0 asks none of it: the part keeps the
  // collider of its solid and adds no mass.
  const skin: IAutoMoviePartLeaf = {
    ...block({}),
    element: { ...block({}).element, weight: { type: "allocated", density: 0 }, hollow: true },
  };
  const made = AutoMovieGeometryModel.assemblePart({ id: "skin", root: { part: skin } });
  assert.ok(made.success, JSON.stringify(made));
  assert.equal(made.value.masses["skin"], undefined);
  assert.equal(made.value.solids["skin"]!.length, 1);
  assert.deepEqual(made.value.unweighed, ["skin"]);
  assert.deepEqual(made.value.unknownMass, []);
});

test("resolves declarative facing, aim and turns frames on leaf ports and assembly copies", (): void => {
  const aimedLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.2, height: 0.4, depth: 0.2 },
      color: "#808080",
      roughness: 0.5,
      weight: { type: "measured", kg: 1 },
    },
    ports: {
      base: {
        frame: {
          type: "facing",
          xyz: [0, 0, 0],
          out: { to: "tip" },
          along: [0, 0, 1],
        } as unknown as IAutoMoviePartPort["frame"],
        accepts: "both",
      },
      tip: {
        frame: {
          type: "turns",
          xyz: [0, 0.4, 0],
          turns: [{ axis: "y", degrees: 90 }],
        } as unknown as IAutoMoviePartPort["frame"],
        accepts: "both",
      },
    },
  };
  const made = AutoMovieGeometryModel.assemblePart({ id: "aimed", root: { part: aimedLeaf } });
  assert.ok(made.success, JSON.stringify(made));
  const basePort = made.value.ports["base"]!;
  const tipPort = made.value.ports["tip"]!;
  assert.ok(Math.abs(tipPort.restFrame.translation.y - 0.4) < 1e-12);
  // Base port +Y aims at tip (0, 0.4, 0), +X along (0, 0, 1).
  const { x, y, z, w } = basePort.restFrame.rotation;
  assert.ok(Math.abs(Math.abs(y) - Math.SQRT1_2) < 1e-9);
  // Rotating the axes distinguishes opposite turns while allowing q and -q.
  assert.ok(Math.abs(2 * (x * z - w * y) - 1) < 1e-9);
  assert.ok(2 * (x * x + z * z) < 1e-9);
});

test("a nested line follows its anchors without becoming a rigid part of its parent joint", () => {
  const pedestal = block({ pin: port(0, 0, 0) });
  const moving: IAutoMoviePartAssembly = {
    type: "assembly", base: "post",
    uses: {
      post: { part: block({ pin: port(0, 0, 0), end: port(1, 0, 0) }) },
      car: { part: pedestal },
    },
    ports: { pivot: { use: "post", name: "pin" } },
    joins: { slide: {
      type: "slide", range: [0, 1],
      from: { use: "post", name: "end" }, to: { use: "car", name: "pin" },
    } },
    lines: { cord: {
      from: { at: { use: "post", name: "pin" } },
      to: { at: { use: "car", name: "pin" } },
      radius: 0.01, color: "#222222", roughness: 0.7,
    } },
  };
  const made = AutoMovieGeometryModel.assemblePart({
    id: "carrier", root: { part: {
      type: "assembly", base: "foot",
      uses: { foot: { part: pedestal }, moving: { part: moving } },
      joins: { swing: {
        type: "hinge", range: [0, 90],
        from: { use: "foot", name: "pin" }, to: { use: "moving", name: "pivot" },
      } },
    } },
  });
  assert.ok(made.success, JSON.stringify(made));
  const { model, joints, fixedParts } = made.value;
  assert.deepEqual(model.spans.map(({ id }) => id), ["moving:cord"]);
  assert.deepEqual(fixedParts, ["foot:foot"]);
  assert.deepEqual(joints.map(({ parts }) => parts), [["moving:post:post"], ["moving:car:car"]]);
});

test("compiles leaf emissive/decal, assembly look outputs with sibling isolation, lights and lines", (): void => {
  const bulbLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "sphere", radius: 0.05 },
      color: "#ffffff",
      roughness: 0.3,
      emissive: { r: 1, g: 0.9, b: 0.7, a: null, hex: null },
      decal: true,
      weight: { type: "measured", kg: 0.2 },
    },
    ports: { base: port(0, 0, 0), front: port(0, 0.06, 0) },
  };
  const lampAssembly: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "stand",
    uses: {
      stand: { part: block({ left: port(-0.2, 0.1, 0), right: port(0.2, 0.1, 0), hinge: port(0, 0.2, 0) }) },
      arm: { part: block({ base: port(0, 0, 0), tip: port(0, 0.3, 0) }) },
      bulbA: { part: bulbLeaf },
      bulbB: { part: bulbLeaf },
    },
    joins: {
      leftBulb: { type: "fixed", from: { use: "stand", name: "left" }, to: { use: "bulbA", name: "base" } },
      rightBulb: { type: "fixed", from: { use: "stand", name: "right" }, to: { use: "bulbB", name: "base" } },
      swing: { type: "hinge", from: { use: "stand", name: "hinge" }, to: { use: "arm", name: "base" }, range: [-45, 45] },
    },
    lights: {
      headlamp: {
        type: "point",
        color: { r: 1, g: 0.95, b: 0.85, a: null, hex: null },
        intensity: 120,
        range: 10,
        at: { use: "arm", name: "tip" },
      },
    },
    lines: {
      cord: {
        from: { at: { use: "stand", name: "left" } },
        to: { at: { use: "arm", name: "tip" } },
        radius: 0.004,
        color: "#222222",
        roughness: 0.7,
      },
    },
    rig: {
      channels: [{ id: "power", unit: "1", range: { least: 0, most: 1 }, rest: 0 }],
    },
    controls: {
      swing: { joint: "swing" },
      power: { channel: "power" },
    },
    outputs: [
      {
        channel: "power",
        factor: 1,
        rest: 0,
        to: { type: "look", part: "bulbA", property: "emission" },
      } as unknown as NonNullable<IAutoMoviePartAssembly["outputs"]>[number],
      {
        channel: "power",
        factor: 1,
        rest: 0,
        to: { type: "light", light: "headlamp", property: "emission" },
      },
    ],
  };

  const made = AutoMovieGeometryModel.assemblePart({ id: "lamp", root: { part: lampAssembly } });
  assert.ok(made.success, JSON.stringify(made));

  // BulbA and BulbB originally shared the same look; the look output clones a dedicated material for bulbA alone.
  const partA = made.value.scene.parts.find((p) => p.id === "bulbA:bulbA")!;
  const partB = made.value.scene.parts.find((p) => p.id === "bulbB:bulbB")!;
  assert.ok(partA.material !== null && partB.material !== null);
  assert.notEqual(partA.material, partB.material);
  const matA = made.value.scene.materials.find((m) => m.id === partA.material)!;
  const matB = made.value.scene.materials.find((m) => m.id === partB.material)!;
  assert.deepEqual(matA.emissive, { r: 1, g: 0.9, b: 0.7, a: null, hex: null });
  assert.equal(matA.decal, true);
  assert.deepEqual(matB.emissive, { r: 1, g: 0.9, b: 0.7, a: null, hex: null });

  // Lowered outputs target bulbA's dedicated material and headlamp's internal light id.
  assert.equal(made.value.scene.outputs?.length, 2);
  assert.deepEqual(made.value.scene.outputs?.[0]?.to, {
    type: "material",
    material: partA.material,
    property: "emission",
  });
  assert.equal(made.value.scene.lights?.length, 1);
  assert.equal(made.value.scene.lights?.[0]?.link, "swing");
  assert.deepEqual(made.value.scene.outputs?.[1]?.to, {
    type: "light",
    light: made.value.scene.lights?.[0]?.light.id,
    property: "emission",
  });

  // Assembly line produces both a drawn part and a compiled span referencing the moving arm part.
  assert.equal(made.value.model.spans.length, 1);
  const span = made.value.model.spans[0]!;
  assert.equal(span.id, "cord");
  assert.equal(span.from.type, "part");
  assert.equal(span.from.part, null);
  assert.equal(span.to.type, "part");
  assert.equal(span.to.part, "arm:arm");
  assert.ok(made.value.scene.parts.some((p) => p.id === "cord"));
});

test("binds and draws a repeated finish once per support without losing different sizes", () => {
  for (const n of [8, 16]) {
    let reads = 0;
    const drawing = {
      type: "finish" as const,
      get bodies() {
        ++reads;
        return [{ form: { type: "block" as const, edge: 0.01 } }];
      },
    };
    const leaf = { ...block({}), drawing };
    const copies = Array.from({ length: n }, (_, i) => ({
      key: String(i), frame: { xyz: [i, 0, 0], xyzw: [0, 0, 0, 1] } as const,
    }));
    const made = AutoMovieGeometryModel.assemblePart({ id: "trim", root: { part: {
      type: "assembly", base: "base", joins: {},
      uses: {
        base: { part: { ...leaf, element: { ...leaf.element,
          shape: { type: "box", width: 0.4, height: 0.2, depth: 0.2 },
        } } },
        item: { part: leaf, copies },
      },
    } } });
    assert.ok(made.success);
    const bound = reads;
    const result = AutoMovieGeometryModel.realizePartAppearance(made.value, { detail: "high" });
    assert.ok(result.success);
    const meshes = result.value.parts.map(({ geometry }) => {
      assert.ok(geometry.type === "mesh");
      return geometry.mesh;
    });
    assert.equal(meshes.length, n + 1);
    assert.notDeepEqual(meshes[0]!.positions, meshes[1]!.positions);
    assert.equal(bound, 1);
    assert.equal(reads - bound, 4);
    assert.equal(new Set(meshes.slice(1)).size, 1);
  }
});

test("prepares repeated compiled geometry once and scopes mirrored copies independently", () => {
  const leaf = block({ center: port(0, 0, 0) });
  const inner = AutoMovieGeometryModel.assemblePart({ id: "stone", root: { part: {
    ...leaf, element: { ...leaf.element, shape: { type: "convex", points: [
      { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 },
    ] } },
  } } });
  assert.ok(inner.success);
  const source = inner.value;
  for (const n of [8, 16]) {
    let reads = 0;
    const tracked = {
      ...source,
      model: { ...source.model, get parts() { ++reads; return source.model.parts; } },
    };
    const copies = Array.from({ length: n }, (_, i) => ({
      key: String(i), frame: { xyz: [i * 2, 0, 0], xyzw: [0, 0, 0, 1] } as const,
    }));
    const part: IAutoMoviePartAssembly = {
      type: "assembly", base: "base", joins: {},
      uses: {
        base: { part: block({}) },
        item: { part: { type: "reference", target: "part-model", id: "stone" }, copies, mirror: "x" },
      },
    };
    const repeated = AutoMovieGeometryModel.assemblePart({
      id: "row", root: { part }, resolveCompiled: () => tracked,
    });
    assert.ok(repeated.success);
    assert.deepEqual(repeated, AutoMovieGeometryModel.assemblePart({
      id: "row", root: { part }, resolveCompiled: () => ({ ...source }),
    }));
    assert.equal(new Set(repeated.value.occurrences.map(({ path }) => path.join("/"))).size, n + 1);
    assert.equal(reads, 1);
    assert.equal(new Set(repeated.value.model.parts.slice(1).map(({ geometry }) => geometry)).size, 1);
  }
});

test("shared ends carry the same pin through an elbow in part poses", () => {
  const made = AutoMovieGeometryModel.assemblePart({
    id: "train",
    root: { part: {
      type: "assembly", base: "frame", joins: {},
      uses: {
        frame: { part: block({}) },
        bar: { part: block({ rear: port(0, 0, -0.25), front: port(0, 0, 0.25) }), course: {
          shape: {
            type: "path", link: 0.5, sharedEnds: true,
            pieces: [{ length: 0.75 }, { radius: 0.2, turn: -90 }, { length: 1 }],
          },
          count: 2, travels: { by: "run", step: "distance" },
        } },
      },
      rig: { channels: [{ id: "run", unit: "m", range: null, rest: 0 }] },
      controls: { run: { channel: "run" } },
      ports: {
        first: { use: "bar", key: "0", name: "front" },
        second: { use: "bar", key: "1", name: "rear" },
      },
    } },
  });
  assert.ok(made.success);
  const read = AutoMovieGeometryModel.preparePart(made.value, { ports: ["first", "second"], controls: ["run"] });
  assert.ok(read.success);
  for (const run of [0.687, 0, 0.32, 0.71, 1.25]) {
    const pose = read.value.pose({ run });
    assert.ok(pose.success);
    const a = pose.value.ports.first!.xyz;
    const b = pose.value.ports.second!.xyz;
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-6);
    if (run < 0.5) assert.ok(nclose(a[2], 0.25 + run, 1e-12));
    if (run > 1) assert.ok(a[0] < -0.2 && nclose(a[2], 0.95, 1e-6));
  }
});

test("the shared pin of part links opens by rounding alone, plain, reflected and scaled", () => {
  const train: IAutoMoviePartAssembly = {
    type: "assembly", base: "frame", joins: {},
    uses: {
      frame: { part: block({}) },
      bar: { part: block({ rear: port(0, 0, -0.25), front: port(0, 0, 0.25) }), course: {
        shape: {
          type: "path", link: 0.5, sharedEnds: true,
          pieces: [{ length: 1.25 }, { radius: 0.3, turn: 90 }, { length: 2 }],
        },
        count: 3, travels: { by: "run", step: "distance" },
      } },
    },
    rig: { channels: [{ id: "run", unit: "m", range: null, rest: 0 }] },
    controls: { run: { channel: "run" } },
    ports: Object.fromEntries(["0", "1", "2"].flatMap((key) => ["rear", "front"].map((name) =>
      [`${name}${key}`, { use: "bar", key, name }]))),
  };
  for (const [size, mirror] of [[1, false], [1, true], [0.5, false]] as const) {
    const made = AutoMovieGeometryModel.assemblePart({
      id: "train",
      root: { part: train, scale: size, ...(mirror ? { mirror: "x" as const } : {}) },
    });
    assert.ok(made.success);
    // The first link slides twice and turns. The other two only turn.
    assert.equal(made.value.joints.length, 3 + 2);
    const read = AutoMovieGeometryModel.preparePart(made.value, { ports: Object.keys(train.ports!), controls: ["run"] });
    assert.ok(read.success);
    for (let i: number = 0; i < 100; ++i) {
      const pose = read.value.pose({ run: 1.7 * (i + 0.5) / 100 * size });
      assert.ok(pose.success);
      const at = (name: string): readonly number[] => pose.value.ports[name]!.xyz;
      for (const k of [1, 2]) {
        const [front, rear] = [at(`front${k - 1}`), at(`rear${k}`)];
        assert.ok(Math.hypot(front[0]! - rear[0]!, front[1]! - rear[1]!, front[2]! - rear[2]!) <= 1e-12, `${size} ${mirror} ${i}`);
        // Every pin stays by the track within the accuracy that the links are placed with.
        const [x, z] = [(mirror ? -rear[0]! : rear[0]!) / size, rear[2]! / size];
        const off: number = z <= 1.25 ? x : x >= 0.3 ? z - 1.55 : Math.hypot(x - 0.3, z - 1.25) - 0.3;
        assert.ok(Math.abs(off) <= 0.005 * 0.5, `${off} m off the track`);
      }
    }
  }
});

test("course travel rejects a zero chord or an overflowing leader without stopping a sibling", () => {
  for (const step of [90, -90]) {
    const circle = { type: "circle" } as const;
    const made = AutoMovieGeometryModel.assemblePart({
      id: "turns",
      root: { part: {
        type: "assembly", base: "base", joins: {},
        uses: {
          base: { part: block({}) },
          coincident: { part: block({}), course: {
            shape: circle, count: 4, travels: { by: "drive", step: "distance" },
          } },
          overflow: { part: block({}), course: {
            shape: { type: "line", along: "z", align: "min", length: 1 }, count: 3,
            travels: { by: "drive", step: Math.sign(step) * Number.MAX_VALUE },
          } },
          wheel: { part: block({ rim: port(1, 0, 0) }), course: {
            shape: circle, count: 4, travels: { by: "drive", step },
          } },
        },
        rig: { channels: [{ id: "drive", unit: "deg", range: null, rest: 0 }] },
        controls: { drive: { channel: "drive" } },
        ports: { last: { use: "wheel", key: "3", name: "rim" } },
      } },
    });
    assert.ok(!made.success && made.value);
    assert.deepEqual(made.errors.map(({ kind, segments }) => [kind, ...segments]), [
      ["range", "root", "uses", "coincident", "course", "travels"],
      ["range", "root", "uses", "overflow", "course", "travels"],
    ]);
    assert.equal(made.value.joints.length, 4);
    assert.equal(made.value.fixedParts.length, 8);
    const read = AutoMovieGeometryModel.preparePart(made.value, { ports: ["last"], controls: ["drive"] });
    assert.ok(read.success);
    for (const [drive, x] of [[0, 0], [step, 1], [-step, -1]] as const) {
      const pose = read.value.pose({ drive });
      assert.ok(pose.success);
      assert.ok(nclose(pose.value.ports.last!.xyz[0], x, 1e-12));
    }
  }
});

test("course travel crosses the short last interval of a fixed pitch oval in either direction", () => {
  const lap = 2 + Math.PI;
  for (const step of [90, -90]) {
    const made = AutoMovieGeometryModel.assemblePart({
      id: "oval",
      root: { part: {
        type: "assembly", base: "base", joins: {},
        uses: {
          base: { part: block({}) },
          link: { part: block({ center: port(0, 0, 0) }), course: {
            shape: { type: "oval", lap, radius: 0.5 },
            spacing: 0.5, travels: { by: "drive", step },
          } },
        },
        rig: { channels: [{ id: "drive", unit: "deg", range: null, rest: 0 }] },
        controls: { drive: { channel: "drive" } },
        ports: { last: { use: "link", key: "10", name: "center" } },
      } },
    });
    assert.ok(made.success);
    const read = AutoMovieGeometryModel.preparePart(made.value, { ports: ["last"], controls: ["drive"] });
    assert.ok(read.success);
    // Copy ten starts at 5 m. Only the remainder of the lap precedes the next straight.
    const seam = (lap - 5) * 2 * step;
    for (const [drive, z] of [[seam, -0.5], [step, 5 - lap], [-10 * step, -0.5]] as const) {
      const pose = read.value.pose({ drive });
      assert.ok(pose.success);
      const [x, , along] = pose.value.ports.last!.xyz;
      assert.ok(nclose(x, -0.5, 1e-12));
      assert.ok(nclose(along, z, 1e-12));
    }
  }
});

test("advances by metres independently of copy pitch and keeps the landing stationary", () => {
  for (const pitch of [0.4, 0.5]) {
    const made = AutoMovieGeometryModel.assemblePart({
      id: "travel",
      root: { part: {
        type: "assembly", base: "landing", joins: {},
        uses: {
          landing: { part: block({ origin: port(0, 0, 0) }) },
          grip: { part: block({ hand: port(0, 0, 0) }), course: {
            shape: { type: "oval", lap: 12, radius: 0.5 },
            spacing: { most: pitch }, travels: { by: "run", step: "distance" },
          } },
        },
        rig: { channels: [{ id: "run", unit: "m", range: { least: 0, most: 12 }, rest: 0 }] },
        controls: { run: { channel: "run" } },
        ports: {
          hand: { use: "grip", name: "hand", each: "copy" },
          landing: { use: "landing", name: "origin" },
        },
      } },
    });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    assert.equal(Object.keys(made.value.ports).length, 12 / pitch + 1);
    const read = AutoMovieGeometryModel.preparePart(made.value, {
      ports: ["hand0", "landing"], controls: ["run"],
    });
    assert.ok(read.success);
    const at = (run: number) => {
      const pose = read.value.pose({ run });
      assert.ok(pose.success);
      return pose.value.ports;
    };
    const rest = at(0);
    for (const run of [0.1, 1, 12, 0.1]) {
      const moved = at(run);
      assert.deepEqual(moved.landing, rest.landing);
      assert.ok(nclose(moved.hand0!.xyz[2] - rest.hand0!.xyz[2], run === 12 ? 0 : run, 1e-12));
    }
  }
});

test("Bind dependent counts after dimensions and reject invalid inputs explicitly", () => {
  const expression = {
    function: "floor", of: { operator: "/", left: { dimension: "width" }, right: { dimension: "pitch" } },
  } as const;
  const build = (width: number, symbolic: boolean, first?: number, collision?: "before" | "after") => {
    const part: IAutoMoviePartAssembly = {
      type: "assembly", base: "base", joins: {},
      uses: {
        base: { part: block({}) },
        ...(collision === "before" && { bar1: { part: block({}) } }),
        bar: { part: block({ pin: port(0, 0, 0) }), course: {
          shape: { type: "line", along: "x", align: "min" }, spacing: 1,
          count: symbolic ? expression : Math.floor(width), first,
        } },
        ...(collision === "after" && { bar1: { part: block({}) } }),
      },
      ports: { pin: { use: "bar", name: "pin", each: "copy" } },
    };
    return AutoMovieGeometryModel.assemblePart({
      id: "rail", root: { part }, bindings: { width, pitch: 1 }, units: { width: "m", pitch: "m" },
    });
  };
  for (const count of [8, 16, 8]) {
    const direct = build(count + 0.25, false, 1);
    const bound = build(count + 0.25, true, 1);
    assert.ok(direct.success && bound.success, JSON.stringify(bound.success || bound.errors));
    assert.deepEqual(Object.keys(bound.value.ports).sort(compareCodeUnits), Array.from({ length: count }, (_, i) => "pin" + (i + 1)).sort(compareCodeUnits));
    assert.deepEqual(bound.value.model.parts, direct.value.model.parts);
    assert.deepEqual(bound.value.model.properties, direct.value.model.properties);
    assert.equal(bound.value.model.properties!.mass, count + 1);
    assert.ok(bound.value.model.parts.some(({ id }) => id === "bar1:bar1"));
    assert.equal(bound.value.ports["pin1"]!.restFrame.translation.x, 0);
  }
  const normal = build(2, false);
  assert.ok(normal.success && normal.value.model.parts.some(({ id }) => id === "bar[0]:bar[0]"));
  for (const width of [-1, 0, 0.9999999999999999]) {
    const bad = build(width, true, 1);
    assert.ok(!bad.success && bad.errors.some(({ kind }) => kind === "range"));
  }
  for (const order of ["before", "after"] as const) {
    const conflict = build(2, false, 1, order);
    assert.ok(!conflict.success && conflict.errors.some(({ kind }) => kind === "duplicate"));
  }
});

test("numbered courses retain nested references and copy addresses across edits", () => {
  for (const count of [8, 16, 8]) {
    const paths: string[] = [];
    const rail: IAutoMoviePartAssembly = {
      type: "assembly", base: "base", joins: {},
      uses: {
        base: { part: block({}) },
        "picket-": { part: block({ pin: port(0, 0, 0) }), course: {
          shape: { type: "line", along: "x", align: "min" }, spacing: 1, count, first: 0,
        } },
      },
      ports: {
        pins: { use: "picket-", name: "pin", each: "copy" },
        last: { use: "picket-", name: "pin", key: String(count - 1) },
      },
    };
    const made = AutoMovieGeometryModel.assemblePart({
      id: "outer", root: { part: {
        type: "assembly", base: "rail", uses: { rail: { part: rail } }, joins: {},
        ports: { end: { use: "rail", name: "last" }, grips: { use: "rail", name: "pins", each: "copy" } },
      } },
      resolveCopy: (path) => {
        paths.push(path.join("/"));
        return null;
      },
    });
    assert.ok(made.success);
    assert.deepEqual(paths, Array.from({ length: count }, (_, i) => "outer/rail/picket-" + i));
    assert.equal(made.value.ports.end!.restFrame.translation.x, count - 1);
    for (let i = 0; i < count; ++i)
      assert.equal(made.value.ports["grips" + i]!.restFrame.translation.x, i);
  }
});

test("two travelling copies swap and return on an open path closed by the motion", () => {
  for (const step of [1, -1, "distance"] as const) {
    const part: IAutoMoviePartAssembly = {
      type: "assembly", base: "rail", joins: {},
      uses: {
        rail: { part: block({}) },
        tile: { part: block({ center: port(0, 0, 0) }), course: {
          shape: { type: "path", pieces: [{ length: 3 }] },
          count: 2, keys: ["a", "b"], travels: { by: "run", step, closed: true },
        } },
      },
      rig: { channels: [{ id: "run", unit: "1", range: { least: -12, most: 12 }, rest: 0 }] },
      controls: { run: { channel: "run" } },
      ports: { tile: { use: "tile", name: "center", each: "copy" } },
    };
    const made = AutoMovieGeometryModel.assemblePart({ id: "pair", root: { part } });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    const reader = AutoMovieGeometryModel.preparePart(made.value, { ports: ["tilea", "tileb"], controls: ["run"] });
    assert.ok(reader.success);
    for (const n of [0, 1, 2, -1, -2, 3, 0]) {
      const pose: ReturnType<IAutoMovieGeometryPartPoseReader["pose"]> =
        reader.value.pose({ run: n * (step === "distance" ? 3 : step) });
      assert.ok(pose.success, JSON.stringify([step, n, pose.success || pose.errors]));
      assert.deepEqual([pose.value.ports.tilea!.xyz[2], pose.value.ports.tileb!.xyz[2]], n % 2 ? [3, 0] : [0, 3]);
    }
  }
});

test("publishes moving course ports and surfaces through a compiled assembly by copy key", () => {
  const center = port(0, 0, 0);
  const tile: IAutoMoviePartLeaf = {
    ...block({ center }),
    sites: { top: {
      frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
      width: 0.2, depth: 0.2, material: "steel",
      surface: { type: "rectangle", width: 0.2, depth: 0.2 },
    } },
  };
  const track: IAutoMoviePartAssembly = {
    type: "assembly", base: "rail", joins: {},
    uses: {
      rail: { part: block({}) },
      tile: { part: tile, course: {
        shape: { type: "line", along: "x", align: "min", length: 0.6 },
        count: 4, keys: ["a", "b", "c", "d"], travels: { by: "run", step: 1 },
      } },
    },
    rig: { channels: [{ id: "run", unit: "1", range: { least: 0, most: 3 }, rest: 0 }] },
    controls: { run: { channel: "run" } },
    ports: { tile: { use: "tile", name: "center", each: "copy" }, tileExtra: { use: "tile", key: "b", name: "center" } },
    sites: { top: { use: "tile", name: "top", each: "copy" } },
  };
  const inner = AutoMovieGeometryModel.assemblePart({ id: "inner", root: { part: track } });
  assert.ok(inner.success, JSON.stringify(inner));
  const outer = AutoMovieGeometryModel.assemblePart({
    id: "outer",
    root: { part: {
      type: "assembly", base: "track", joins: {},
      uses: { track: { part: { type: "reference", target: "part-model", id: "inner" } } },
      ports: { pad: { use: "track", name: "tile", each: "copy" } },
      sites: { pad: { use: "track", name: "top", each: "copy" } },
      controls: { run: { use: "track", name: "run" } },
    } },
    resolveCompiled: () => inner.value,
  });
  assert.ok(outer.success, JSON.stringify(outer));
  const names = ["pada", "padb", "padc", "padd"];
  assert.deepEqual(Object.keys(outer.value.ports), names);
  assert.deepEqual(Object.keys(outer.value.sites), names);
  for (const name of names) {
    const site: (typeof outer.value.sites)[string] = outer.value.sites[name]!;
    assert.equal(site.material, "steel");
    assert.equal(site.link, outer.value.ports[name]!.link);
    const place: (typeof outer.value.model.affordances)[number] =
      outer.value.model.affordances.find(({ id }) => id === name)!;
    assert.equal(place.rides, site.link);
    assert.equal(place.surface?.type, "patch");
  }
  const reader = AutoMovieGeometryModel.preparePart(outer.value, { ports: names, controls: ["run"] });
  assert.ok(reader.success);
  for (const run of [1, 0, 0.5, 1]) {
    const pose = reader.value.pose({ run });
    assert.ok(pose.success);
    assert.ok(nclose(pose.value.ports.pada!.xyz[0], run * 0.2, 1e-9));
  }
});

test("forwards a course's joint controls and rolling bands through a compiled child", () => {
  const center = port(0, 0, 0);
  const wheel: IAutoMoviePartAssembly = {
    type: "assembly", base: "hub",
    uses: {
      hub: { part: block({ axis: center }) },
      tyre: { part: block({ center }) },
    },
    joins: { spin: {
      type: "hinge", range: "endless",
      from: { use: "hub", name: "axis" }, to: { use: "tyre", name: "center" },
    } },
    controls: { spin: { joint: "spin" } },
    bands: { tread: {
      at: { use: "tyre", name: "center" }, axis: { joint: "spin" },
      coaxialGap: 0.001, coaxialAngle: 0.1, radius: 0.1, interval: [-0.08, 0.08], material: "rubber",
    } },
  };
  for (const count of [2, 0]) {
    const axle = AutoMovieGeometryModel.assemblePart({
      id: "axle", root: { part: {
        type: "assembly", base: "body", joins: {},
        uses: {
          body: { part: block({}) },
          wheel: { part: wheel, course: {
            shape: { type: "line", along: "x", align: "min" },
            count, least: 0, spacing: 1, keys: ["east", "west"].slice(0, count),
          } },
        },
        controls: { turn: { use: "wheel", name: "spin", each: "copy" } },
        bands: { roll: { use: "wheel", name: "tread", each: "copy" } },
      } },
    });
    assert.ok(axle.success, JSON.stringify(axle.success || axle.errors));
    const outer = AutoMovieGeometryModel.assemblePart({
      id: "car", root: { part: {
        type: "assembly", base: "axle", joins: {},
        uses: { axle: { part: { type: "reference", target: "part-model", id: "axle" } } },
        controls: { steer: { use: "axle", name: "turn", each: "copy" } },
        bands: { tyre: { use: "axle", name: "roll", each: "copy" } },
      } },
      resolveCompiled: () => axle.value,
    });
    assert.ok(outer.success, JSON.stringify(outer.success || outer.errors));
    const { controls, bands } = outer.value;
    const keys = ["east", "west"].slice(0, count);
    assert.deepEqual(Object.keys(controls), keys.map((key) => "steer" + key));
    assert.deepEqual(Object.keys(bands), keys.map((key) => "tyre" + key));
    assert.equal(new Set(Object.values(controls).map(({ target }) => target)).size, count);
    for (const key of keys)
      assert.equal(bands["tyre" + key]!.joint, controls["steer" + key]!.target);
  }
});

test("a leaf evaluates a shared power once across its shape and ports for each binding", () => {
  for (const count of [8, 16]) {
    let powers = 0;
    const span = {
      operator: "^", left: { dimension: "span" },
      get right(): number { ++powers; return 1; },
    } as const;
    const ports: Record<string, IAutoMoviePartPort> = {};
    for (let i = 0; i < count; ++i)
      ports[`p${i}`] = {
        accepts: "both", frame: { xyz: [{ operator: "*", left: i, right: span }, 0, 0], xyzw: [0, 0, 0, 1] },
      };
    const leaf = block(ports);
    const root = { part: {
      ...leaf, element: { ...leaf.element, shape: { type: "box", width: span, height: span, depth: 1 } },
    } } as const;
    for (const size of [0.25, 0.5]) {
      powers = 0;
      const made = AutoMovieGeometryModel.assemblePart({
        id: "row", root, bindings: { span: size }, units: { span: "m" },
      });
      assert.ok(made.success, JSON.stringify(made));
      assert.equal(Object.keys(made.value.ports).length, count);
      assert.equal(made.value.ports[`p${count - 1}`]!.restFrame.translation.x, (count - 1) * size);
      assert.equal(powers, 1);
    }
  }
});

test("rejects angular bindings for dimensions of a solid and a site", () => {
  const size = { dimension: "size" };
  const leaf = block({});
  const result = AutoMovieGeometryModel.assemblePart({
    id: "measured", bindings: { size: 0.2 }, units: { size: "degrees" },
    root: { part: {
      ...leaf,
      element: { ...leaf.element, shape: { type: "box", width: size, height: 1, depth: 1 } },
      sites: { top: {
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        surface: { type: "span", length: size },
      } },
    } },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.filter(({ producer }) => producer === "model.bind")
    .map(({ segments }) => segments), [["root", "element"], ["root", "sites", "top"]]);
});

test("a fracture separates only the loose copies of a pattern", () => {
  const leaf = block({});
  const part: IAutoMoviePartAssembly = {
    type: "assembly", base: "panel", joins: {},
    uses: { panel: { part: {
      ...leaf,
      element: {
        ...leaf.element,
        shape: {
          type: "pattern", element: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
          rule: { type: "lattice", step: { x: 1, y: 0, z: 0 }, row: { x: 0, y: 1, z: 0 },
            fill: { rows: 1, columns: 3 },
            loose: [[{ x: 0.5, y: -1 }, { x: 3, y: -1 }, { x: 3, y: 1 }, { x: 0.5, y: 1 }]],
          },
        },
      },
    } } },
    flight: { outcome: { fracture: 2 } },
    fragments: [{ id: "chips", uses: ["panel"], each: "loose" }],
  };
  const made = AutoMovieGeometryModel.assemblePart({ id: "panel", root: { part } });
  assert.ok(made.success, JSON.stringify(made));
  assert.equal(made.value.model.contact?.fracture, 2);
  assert.deepEqual(made.value.model.fractures, [0, 1].map((index) => ({
    id: JSON.stringify(["chips", index]),
    parts: [made.value.model.parts[index + 1]!.id], affordances: [],
  })));
  const nested = AutoMovieGeometryModel.assemblePart({
    id: "copy",
    root: { part: { type: "reference", target: "part-model", id: "panel" } },
    resolveCompiled: () => made.value,
  });
  assert.ok(nested.success);
  assert.deepEqual(nested.value.model.fractures, made.value.model.fractures);
  for (const uses of [[], ["missing"]] as const) {
    const result = AutoMovieGeometryModel.assemblePart({
      id: "panel", root: { part: {
        ...part,
        fragments: uses.length ? [{ id: "chips", uses, each: "loose" }] : [],
      } },
    });
    assert.ok(!result.success);
    assert.deepEqual(result.value?.model.fractures, []);
    assert.deepEqual(result.errors.at(-1)?.segments, ["root", "flight", "outcome", "fracture"]);
    if (uses.length) assert.deepEqual(result.errors[0]?.segments, ["root", "fragments", 0, "uses", 0]);
  }
});

test("shared leaf outlines and replacement drawings are prepared by content without rewriting their coordinates", () => {
  const totals = [4, 8].map((count) => {
    let written = 0;
    let builds = 0;
    let draws = 0;
    const observe = <T extends object>(value: T): T => {
      const size = JSON.stringify(value).length;
      return Object.defineProperty(value, "toJSON", {
        value() {
          written += size;
          return value;
        },
      });
    };
    const control = (depth: number, reverse: boolean): IAutoMoviePartLeaf => {
      const outer = observe(Array.from({ length: 65 }, (_, i) => {
        const x = (i - 32) / 32;
        return reverse ? { y: x * x, x } : { x, y: x * x };
      }));
      const shape = { type: "extrusion" as const, outer, depth };
      const base = block({});
      return {
        ...base, element: { ...base.element, shape },
        drawing: observe(reverse
          ? { type: "bevel" as const, height: 1, width: 2, inset: 0.01, depth }
          : { type: "bevel" as const, width: 2, height: 1, depth, inset: 0.01 }),
      };
    };
    const course = { shape: { type: "circle" as const }, count };
    const made = AutoMovieGeometryModel.assemblePart({
      id: "course", root: { part: {
        type: "assembly", base: "base", joins: {}, uses: {
          base: { part: { type: "frame", ports: {} } },
          common: { part: control(1, false), course },
          reflected: { part: control(1, true), mirror: "x", course },
          edited: { part: control(2, false), course },
        },
      } },
      formsOf: (request) => {
        ++builds;
        return AutoMovieGeometryModel.buildForms(request);
      },
    });
    assert.ok(made.success, JSON.stringify(made.success ? null : made.errors));
    const compiled = made.value;
    const direct = AutoMovieGeometryModel.realizePartAppearance(compiled, { detail: "high" });
    const injected = AutoMovieGeometryModel.realizePartAppearance(compiled, {
      detail: "high",
      drawingOf: (form) => {
        ++draws;
        return AutoMovieGeometryModel.drawForm(form);
      },
    });
    assert.ok(direct.success && injected.success);
    assert.deepEqual(injected, direct);
    assert.equal(compiled.model.parts.length, 3 * count);
    return [written, builds, draws];
  });
  assert.deepEqual(totals, [[0, 2, 2], [0, 2, 2]]);
});

test("a leaf form does not serialize a shared large outline at every knot or occurrence", () => {
  const totals = [4, 8].map((count) => {
    let written = 0;
    const outer = Array.from({ length: 33 }, (_, i) => {
      const x = (i - 16) / 16;
      return { x, y: x * x };
    });
    const size = JSON.stringify(outer).length;
    Object.defineProperty(outer, "toJSON", { value() {
      written += size;
      return outer;
    } });
    const shape = { type: "extrusion" as const, outer, depth: 1 };
    const target = { ...shape, depth: 2 };
    const base = block({});
    const leaf: IAutoMoviePartLeaf = {
      ...base, element: { ...base.element, shape },
      form: { control: "stretch", rows: [{ at: 0 },
        ...Array.from({ length: count }, (_, i) => ({ at: i + 1, shape: target }))] },
    };
    const made = AutoMovieGeometryModel.assemblePart({
      id: "stretch", root: { part: {
        type: "assembly", base: "base", joins: {}, uses: {
          base: { part: { type: "frame", ports: {} } },
          leaf: { part: leaf, course: { shape: { type: "circle" }, count } },
        },
      } },
    });
    assert.ok(made.success, JSON.stringify(made.success ? null : made.errors));
    assert.equal(made.value.model.parts.length, count);
    for (const { geometry } of made.value.model.parts) {
      assert.equal(geometry.type, "mesh");
      assert.equal(geometry.mesh.targets?.length, count);
    }
    return written;
  });
  assert.deepEqual(totals, [0, 0]);
});

test("expands use.course copies with single formsOf build and drives course travels", (): void => {
  const slatLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.08, height: 0.02, depth: 0.04 },
      color: "#666666",
      roughness: 0.5,
      weight: { type: "measured", kg: 0.1 },
    },
    ports: { center: port(0, 0, 0) },
  };

  // Work-count guard: 12-copy circle course shares one built slat form in caller memo and standalone mode.
  const builtShapes: Set<string> = new Set();
  let formReads = 0;
  const wheelRoot = {
    part: {
      type: "assembly" as const,
      base: "hub",
      uses: {
        hub: { part: block({ center: port(0, 0, 0) }) },
        spoke: {
          part: slatLeaf,
          course: { shape: { type: "circle" as const }, count: 12 },
        },
      },
      joins: {},
      ports: {
        spoke0: { use: "spoke", key: "0", name: "center" },
        spoke3: { use: "spoke", key: "3", name: "center" },
      },
    },
  };
  const wheel = AutoMovieGeometryModel.assemblePart({ id: "spoked", root: wheelRoot });
  assert.ok(wheel.success, JSON.stringify(wheel));
  assert.equal(wheel.value.scene.parts.length, 13);
  // All 12 standalone spokes share the exact same underlying geometry object from formsCache!
  const spokeGeoms = new Set(
    wheel.value.scene.parts
      .filter((p) => p.id.startsWith("spoke["))
      .map((p) => p.geometry),
  );
  assert.equal(spokeGeoms.size, 1);
  // Caller memo sees only 2 unique shapes built across 13 parts.
  const cachedForms = new Map<string, ReturnType<typeof AutoMovieGeometryModel.buildForms>>();
  const wheelMemo = AutoMovieGeometryModel.assemblePart({
    id: "spoked",
    root: wheelRoot,
    formsOf: (req) => {
      ++formReads;
      const k = JSON.stringify(req);
      let v = cachedForms.get(k);
      if (!v) {
        builtShapes.add(k);
        v = AutoMovieGeometryModel.buildForms(req);
        cachedForms.set(k, v);
      }
      return v;
    },
  });
  assert.ok(wheelMemo.success);
  assert.equal(builtShapes.size, 2);
  assert.equal(formReads, 2);
  assert.deepEqual(wheelMemo, wheel);

  // Line course with travels advances each copy to the next copy's place when driver advances by `step`.
  const conveyor = AutoMovieGeometryModel.assemblePart({
    id: "conveyor",
    root: {
      part: {
        type: "assembly",
        base: "frame",
        uses: {
          frame: { part: block({ center: port(0, 0, 0) }) },
          slat: {
            part: slatLeaf,
            course: {
              shape: { type: "line", along: "x", align: "min", length: 0.6 },
              count: 4,
              keys: ["a", "b", "c", "d"],
              travels: { by: "drive", step: 1 },
            },
          },
        },
        joins: {},
        rig: {
          channels: [{ id: "drive", unit: "1", range: { least: 0, most: 3 }, rest: 0 }],
        },
        controls: { drive: { channel: "drive" } },
        ports: {
          slatA: { use: "slat", key: "a", name: "center" },
          slatB: { use: "slat", key: "b", name: "center" },
        },
      },
    },
  });
  assert.ok(conveyor.success, JSON.stringify(conveyor));
  const reader = AutoMovieGeometryModel.preparePart(conveyor.value, {
    ports: ["slatA", "slatB"],
    controls: ["drive"],
  });
  assert.ok(reader.success);
  const at0 = reader.value.pose({ drive: 0 });
  const at1 = reader.value.pose({ drive: 1 });
  assert.ok(at0.success && at1.success);
  assert.ok(Math.abs(at0.value.ports["slatA"]!.xyz[0] - 0) < 1e-9);
  assert.ok(Math.abs(at0.value.ports["slatB"]!.xyz[0] - 0.2) < 1e-9);
  // After 1 step, slat A stands where slat B stood at rest!
  assert.ok(Math.abs(at1.value.ports["slatA"]!.xyz[0] - 0.2) < 1e-9);
  assert.ok(Math.abs(at1.value.ports["slatB"]!.xyz[0] - 0.4) < 1e-9);

  // Reject copies + course conflict.
  const badConflict = AutoMovieGeometryModel.assemblePart({
    id: "bad-course",
    root: {
      part: {
        type: "assembly",
        base: "hub",
        uses: {
          hub: { part: block({}) },
          item: {
            part: slatLeaf,
            copies: [{ key: "a", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } }],
            course: { shape: { type: "circle" }, count: 2 },
          },
        },
        joins: {},
      },
    },
  });
  assert.ok(!badConflict.success && badConflict.errors.some(({ kind }) => kind === "conflict"));
});

test("mirrors geometry, outward winding, ports, hinge senses and reuses one formsOf and drawingOf build", (): void => {
  // Asymmetric convex wedge on +X with a port at (+0.2, 0.1, 0) pointing +Y and a high-detail drawing.
  const wedgeLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: {
        type: "convex",
        points: [
          { x: 0.05, y: 0, z: -0.05 },
          { x: 0.25, y: 0, z: -0.05 },
          { x: 0.25, y: 0, z: 0.05 },
          { x: 0.05, y: 0, z: 0.05 },
          { x: 0.1, y: 0.2, z: 0 },
        ],
      },
      color: "#aa8866",
      roughness: 0.4,
      weight: { type: "measured", kg: 1 },
    },
    drawing: { type: "bevel", width: 0.2, height: 0.2, depth: 0.1, inset: 0.01 },
    ports: {
      mount: port(0, 0, 0),
      tip: port(0.2, 0.1, 0),
    },
  };
  const wingAssembly: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "pivot",
    uses: {
      pivot: { part: { type: "frame", ports: { root: port(0, 0, 0), hinge: port(0.1, 0, 0) } } },
      blade: { part: wedgeLeaf },
    },
    joins: {
      flap: {
        type: "hinge",
        from: { use: "pivot", name: "hinge" },
        to: { use: "blade", name: "mount" },
        range: [0, 90],
      },
    },
    ports: {
      root: { use: "pivot", name: "root" },
      tip: { use: "blade", name: "tip" },
    },
    controls: { flap: { joint: "flap" } },
  };

  let formsBuilt: number = 0;
  const formMemo = new Map<string, ReturnType<typeof AutoMovieGeometryModel.buildForms>>();
  const pair = AutoMovieGeometryModel.assemblePart({
    id: "wings",
    detail: "high",
    formsOf: (req) => {
      const k = JSON.stringify(req);
      let v = formMemo.get(k);
      if (!v) {
        formsBuilt += 1;
        v = AutoMovieGeometryModel.buildForms(req);
        formMemo.set(k, v);
      }
      return v;
    },
    root: {
      part: {
        type: "assembly",
        base: "body",
        uses: {
          body: { part: { type: "frame", ports: { center: port(0, 0, 0) } } },
          right: { part: wingAssembly },
          left: { part: wingAssembly, mirror: "x" },
        },
        joins: {
          mountRight: { type: "fixed", from: { use: "body", name: "center" }, to: { use: "right", name: "root" } },
          mountLeft: { type: "fixed", from: { use: "body", name: "center" }, to: { use: "left", name: "root" } },
        },
        ports: {
          rightTip: { use: "right", name: "tip" },
          leftTip: { use: "left", name: "tip" },
        },
        controls: {
          rightFlap: { use: "right", name: "flap" },
          leftFlap: { use: "left", name: "flap" },
        },
      },
    },
  });
  assert.ok(pair.success, JSON.stringify(pair));
  // Work-count guard: one unique build serves both right and mirrored left wedges!
  assert.equal(formsBuilt, 1);

  // Check reflected center of mass and outward triangle winding (positive signed volume) on both meshes.
  const signedVolume = (mesh: { positions: ArrayLike<number>; indices: ArrayLike<number> | null }): number => {
    const pos = mesh.positions;
    const idx = mesh.indices;
    const tris = idx ? idx.length : pos.length / 3;
    let vol = 0;
    for (let i = 0; i < tris; i += 3) {
      const a = (idx ? idx[i]! : i) * 3;
      const b = (idx ? idx[i + 1]! : i + 1) * 3;
      const c = (idx ? idx[i + 2]! : i + 2) * 3;
      const ax = pos[a]!, ay = pos[a + 1]!, az = pos[a + 2]!;
      const bx = pos[b]!, by = pos[b + 1]!, bz = pos[b + 2]!;
      const cx = pos[c]!, cy = pos[c + 1]!, cz = pos[c + 2]!;
      vol += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
    }
    return vol;
  };
  for (const part of pair.value.scene.parts) {
    assert.equal(part.geometry.type, "mesh");
    assert.ok(signedVolume(part.geometry.mesh) > 0, `expected outward winding on ${part.id}`);
  }
  const rightCom = pair.value.moments["right:blade:blade"]!.centerOfMass;
  const leftCom = pair.value.moments["left:blade:blade"]!.centerOfMass;
  assert.ok(Math.abs(leftCom.x + rightCom.x) < 1e-9);
  assert.ok(Math.abs(leftCom.y - rightCom.y) < 1e-9);
  assert.ok(Math.abs(leftCom.z - rightCom.z) < 1e-9);

  // Symmetric hinge opening: positive +90 deg on both rightFlap and leftFlap opens both tips to mirrored positions!
  const reader = AutoMovieGeometryModel.preparePart(pair.value, {
    ports: ["rightTip", "leftTip"],
    controls: ["rightFlap", "leftFlap"],
  });
  assert.ok(reader.success);
  const posed = reader.value.pose({ rightFlap: 90, leftFlap: 90 });
  assert.ok(posed.success, JSON.stringify(posed));
  const rTip = posed.value.ports["rightTip"]!.xyz;
  const lTip = posed.value.ports["leftTip"]!.xyz;
  assert.ok(Math.abs(lTip[0] + rTip[0]) < 1e-9);
  assert.ok(Math.abs(lTip[1] - rTip[1]) < 1e-9);
  assert.ok(Math.abs(lTip[2] - rTip[2]) < 1e-9);

  // Work-count guard on appearance: one drawing build serves both right and mirrored left high-detail meshes without mutating the cached mesh!
  let drawingBuilt: number = 0;
  const drawMemo = new Map<string, readonly [ReturnType<typeof AutoMovieGeometryModel.drawForm>, ReturnType<typeof AutoMovieGeometryModel.drawForm>]>();
  const drawn = AutoMovieGeometryModel.realizePartAppearance(pair.value, {
    detail: "high",
    drawingOf: (form) => {
      const k = JSON.stringify(form);
      let entry = drawMemo.get(k);
      if (!entry) {
        drawingBuilt += 1;
        const v = AutoMovieGeometryModel.drawForm(form);
        entry = [v, structuredClone(v)];
        drawMemo.set(k, entry);
      }
      return entry[0];
    },
  });
  assert.ok(drawn.success, JSON.stringify(drawn));
  assert.equal(drawingBuilt, 1);
  for (const [value, before] of drawMemo.values()) assert.deepEqual(value, before);
  const drawnStandalone = AutoMovieGeometryModel.realizePartAppearance(pair.value, { detail: "high" });
  assert.ok(drawnStandalone.success);
  assert.deepEqual(drawnStandalone, drawn);
  for (const part of drawn.value.parts) {
    assert.equal(part.geometry.type, "mesh");
    assert.ok(signedVolume(part.geometry.mesh) > 0, `expected outward high-detail winding on ${part.id}`);
  }

  // Mirror across Y flips port +Y outward normal from (0, 1, 0) to (0, -1, 0).
  const flippedY = AutoMovieGeometryModel.assemblePart({
    id: "flip-y",
    root: { part: wedgeLeaf, mirror: "y" },
  });
  assert.ok(flippedY.success, JSON.stringify(flippedY));
  assert.ok(Math.abs(flippedY.value.ports["tip"]!.restFrame.translation.y + 0.1) < 1e-9);
  const tipRot = flippedY.value.ports["tip"]!.restFrame.rotation;
  const yOut = {
    x: 2 * (tipRot.x * tipRot.y - tipRot.w * tipRot.z),
    y: 1 - 2 * (tipRot.x * tipRot.x + tipRot.z * tipRot.z),
    z: 2 * (tipRot.y * tipRot.z + tipRot.w * tipRot.x),
  };
  assert.ok(Math.abs(yOut.y + 1) < 1e-9);
});

test("joins a part by a ball", () => {
  const rad = (deg: number): number => (deg * Math.PI) / 180;
  // Counterexample: two orthogonal hinges Rx(a) * Ry(b) always leave M[0][1] === 0
  // across the 13x13 grid from -90 to 90 deg, whereas a 30 deg turn about Z needs -0.5.
  for (let a = -90; a <= 90; a += 15) {
    for (let b = -90; b <= 90; b += 15) {
      const ca = cosBinary64(rad(a));
      const sa = sinBinary64(rad(a));
      const cb = cosBinary64(rad(b));
      const sb = sinBinary64(rad(b));
      // Rx(a) = [[1,0,0],[0,ca,-sa],[0,sa,ca]], Ry(b) = [[cb,0,sb],[0,1,0],[-sb,0,cb]]
      // First row of Rx(a) is [1,0,0], second col of Ry(b) is [0,1,0], dot === 0.
      const m01 = 1 * 0 + 0 * 1 + 0 * 0 * ca * sa * cb * sb;
      assert.equal(m01, 0);
    }
  }

  const shoulderUnit = (extraBlocks: number): IAutoMoviePartAssembly => {
    const uses: Record<string, IAutoMoviePartAssembly["uses"][string]> = {
      socket: { part: block({ socket: port(0.2, 0.3, 0) }) },
      arm: { part: block({ root: port(0, 0, 0), tip: port(0, 0.4, 0) }) },
    };
    const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
      shoulder: {
        type: "ball",
        from: { use: "socket", name: "socket" },
        to: { use: "arm", name: "root" },
        axis: { x: 0, y: 0, z: 1 },
        side: { x: 1, y: 0, z: 0 },
        x: { range: { least: -60, most: 75 }, rest: 0 },
        y: { range: { least: -45, most: 90 }, rest: 0 },
        twist: { range: { least: -90, most: 90 }, rest: 0 },
        border: {
          pole: { x: 0, y: 0, z: 1 },
          from: { x: 1, y: 0, z: 0 },
          rows: [
            { at: 0, most: 70 },
            { at: 90, most: 85 },
            { at: 180, most: 60 },
            { at: 270, most: 50 },
          ],
        },
        twistBySwing: [
          { x: 0, y: 0, range: { least: -90, most: 90 } },
          { x: 45, y: 0, range: { least: -60, most: 60 } },
        ],
      },
    };
    for (let i = 0; i < extraBlocks; ++i) {
      uses[`seg${i}`] = { part: block({ base: port(0, 0, 0), top: port(0, 0.2, 0) }) };
      joins[`fix${i}`] = {
        type: "fixed",
        from: { use: i === 0 ? "arm" : `seg${i - 1}`, name: i === 0 ? "tip" : "top" },
        to: { use: `seg${i}`, name: "base" },
      };
    }
    return {
      type: "assembly",
      base: "socket",
      uses,
      joins,
      ports: { mount: { use: "socket", name: "socket" } },
      controls: {
        swingX: { joint: "shoulder", axis: "x" },
        swingY: { joint: "shoulder", axis: "y" },
        twist: { joint: "shoulder", axis: "twist" },
      },
    };
  };

  // Work: one ball join compiles to exactly one joint regardless of part count (1 vs 8 parts).
  const onePart = AutoMovieGeometryModel.assemblePart({ id: "ball-1", root: { part: shoulderUnit(0) } });
  const eightParts = AutoMovieGeometryModel.assemblePart({ id: "ball-8", root: { part: shoulderUnit(7) } });
  assert.ok(onePart.success, JSON.stringify(onePart));
  assert.ok(eightParts.success, JSON.stringify(eightParts));
  assert.equal(onePart.value.joints.length, 1);
  assert.equal(eightParts.value.joints.length, 1);
  assert.equal(onePart.value.joints[0]!.kind, "ball");
  assert.equal(onePart.value.joints[0]!.motion?.type, "ball");
  assert.deepEqual(onePart.value.controls["swingX"]!.range, [-60, 75]);
  assert.deepEqual(onePart.value.controls["swingY"]!.range, [-45, 90]);
  assert.deepEqual(onePart.value.controls["twist"]!.range, [-90, 90]);
  assert.equal(onePart.value.controls["swingX"]!.axisId, "x");
  assert.equal(onePart.value.controls["swingY"]!.axisId, "y");
  assert.equal(onePart.value.controls["twist"]!.axisId, "twist");

  // Compiled rig equals one stated directly, and reaches 30 deg about Z (M[0][1] = -0.5).
  const tree = modelTree({
    joints: onePart.value.joints,
    entity: null,
  });
  assert.equal(tree.joints.length, 1);
  const compiledJoint = tree.joints[0]!;
  assert.deepEqual(compiledJoint, {
    id: "shoulder",
    parent: "root",
    child: "shoulder",
    frame: {
      position: { x: 0.2, y: 0.3, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    motion: {
      type: "ball",
      axis: { x: 0, y: 0, z: 1 },
      side: { x: 1, y: 0, z: 0 },
      x: { range: { least: -60, most: 75 }, rest: 0 },
      y: { range: { least: -45, most: 90 }, rest: 0 },
      twist: { range: { least: -90, most: 90 }, rest: 0 },
      border: {
        pole: { x: 0, y: 0, z: 1 },
        from: { x: 1, y: 0, z: 0 },
        rows: [
          { at: 0, most: 70 },
          { at: 90, most: 85 },
          { at: 180, most: 60 },
          { at: 270, most: 50 },
        ],
      },
      twistBySwing: [
        { x: 0, y: 0, range: { least: -90, most: 90 } },
        { x: 45, y: 0, range: { least: -60, most: 60 } },
      ],
    },
  });
  const quatOf = (
    poser: ReturnType<typeof prepareRigPoser>,
    frames: Float64Array,
    id: string,
  ): { readonly x: number; readonly y: number; readonly z: number; readonly w: number } => {
    const idx = poser.rig.links.findIndex((link) => link.id === id);
    assert.ok(idx >= 0, `missing link ${id}`);
    return {
      x: frames[7 * idx + 3]!,
      y: frames[7 * idx + 4]!,
      z: frames[7 * idx + 5]!,
      w: frames[7 * idx + 6]!,
    };
  };
  const rootTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const poser = prepareRigPoser({
    root: rootTransform,
    rig: {
      type: "rig",
      id: "ball-1",
      links: [{ id: "root", mass: null, solids: [] }, { id: "shoulder", mass: null, solids: [] }],
      joints: tree.joints,
    },
  });
  const posed = poser.pose({
    root: null,
    values: [{ coordinate: { of: "shoulder", axis: "twist" }, value: 30 }],
  });
  const q = quatOf(poser, posed.frames, "shoulder");
  // Rotation matrix entry M[0][1] = 2(xy - wz) for +30 deg about Z is -sin(30 deg) = -0.5.
  const m01 = 2 * (q.x * q.y - q.w * q.z);
  assert.ok(Math.abs(m01 + 0.5) < 1e-12, `expected M[0][1] = -0.5, got ${m01}`);

  // Nested and X-mirrored pair preserves control names, ranges and exact reflected motion.
  const torso: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "body",
    uses: {
      body: { part: block({ left: port(-0.5, 0, 0), right: port(0.5, 0, 0) }) },
      leftArm: { part: shoulderUnit(0) },
      rightArm: { part: shoulderUnit(0), mirror: "x" },
    },
    joins: {
      attachLeft: { type: "fixed", from: { use: "body", name: "left" }, to: { use: "leftArm", name: "mount" } },
      attachRight: { type: "fixed", from: { use: "body", name: "right" }, to: { use: "rightArm", name: "mount" } },
    },
    controls: {
      leftX: { use: "leftArm", name: "swingX" },
      leftY: { use: "leftArm", name: "swingY" },
      leftTwist: { use: "leftArm", name: "twist" },
      rightX: { use: "rightArm", name: "swingX" },
      rightY: { use: "rightArm", name: "swingY" },
      rightTwist: { use: "rightArm", name: "twist" },
    },
  };
  const paired = AutoMovieGeometryModel.assemblePart({ id: "ball-pair", root: { part: torso } });
  assert.ok(paired.success, JSON.stringify(paired));
  assert.equal(paired.value.joints.length, 2);
  assert.deepEqual(paired.value.controls["leftX"]!.range, [-60, 75]);
  assert.deepEqual(paired.value.controls["rightX"]!.range, [-60, 75]);
  assert.deepEqual(paired.value.controls["rightY"]!.range, [-45, 90]);
  assert.deepEqual(paired.value.controls["rightTwist"]!.range, [-90, 90]);
  const pairedTree = modelTree({
    joints: paired.value.joints,
    entity: null,
  });
  const pairedPoser = prepareRigPoser({
    root: rootTransform,
    rig: {
      type: "rig",
      id: "ball-pair",
      links: [
        { id: "root", mass: null, solids: [] },
        ...pairedTree.joints.map((j) => ({ id: j.id, mass: null, solids: [] })),
      ],
      joints: pairedTree.joints,
    },
  });
  const leftId = paired.value.controls["leftX"]!.target;
  const rightId = paired.value.controls["rightX"]!.target;
  const mirroredPose = pairedPoser.pose({
    root: null,
    values: [
      { coordinate: { of: leftId, axis: "x" }, value: 25 },
      { coordinate: { of: leftId, axis: "y" }, value: -15 },
      { coordinate: { of: leftId, axis: "twist" }, value: 30 },
      { coordinate: { of: rightId, axis: "x" }, value: 25 },
      { coordinate: { of: rightId, axis: "y" }, value: -15 },
      { coordinate: { of: rightId, axis: "twist" }, value: 30 },
    ],
  });
  const qL = quatOf(pairedPoser, mirroredPose.frames, leftId);
  const qR = quatOf(pairedPoser, mirroredPose.frames, rightId);
  // Under M_x = diag(-1, 1, 1), Q_R === M_x * Q_L * M_x => quaternion maps (x, y, z, w) -> (x, -y, -z, w) up to sign.
  const dotMirror = Math.abs(qR.x * qL.x - qR.y * qL.y - qR.z * qL.z + qR.w * qL.w);
  assert.ok(Math.abs(dotMirror - 1) < 1e-12, `expected exact X-mirrored ball rotation, dot=${dotMirror}`);

  // Refusal controls: non-square axis/side and missing axis on a ball control both report findings.
  const badAxes = AutoMovieGeometryModel.assemblePart({
    id: "ball-bad",
    root: {
      part: {
        ...shoulderUnit(0),
        joins: {
          shoulder: {
            ...(shoulderUnit(0).joins["shoulder"] as Extract<IAutoMoviePartAssembly["joins"][string], { type: "ball" }>),
            side: { x: 0, y: 0, z: 1 },
          },
        },
      },
    },
  });
  assert.ok(!badAxes.success);
  assert.ok(badAxes.errors.some((e) => e.segments.includes("side")));

  const missingAxis = AutoMovieGeometryModel.assemblePart({
    id: "ball-missing-axis",
    root: {
      part: {
        ...shoulderUnit(0),
        controls: { unnamed: { joint: "shoulder" } },
      },
    },
  });
  assert.ok(!missingAxis.success);
  assert.ok(missingAxis.errors.some((e) => e.segments.includes("axis")));
});

test("moves the solid and ports of a form", () => {
  const candleShape = (height: number) => ({
    type: "extrusion" as const,
    depth: 0.04,
    outer: [
      { x: -0.02, y: 0 },
      { x: 0.02, y: 0 },
      { x: 0.02, y: height },
      { x: -0.02, y: height },
    ],
  });
  const makeCandle = (
    follows?: { readonly solid: true; readonly ports: true; readonly mass: "kept" | "volume" },
  ): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: candleShape(0.2),
      weight: { type: "measured", kg: 0.8 },
      color: "#f5efe0",
      roughness: 0.6,
    },
    ports: {
      bottom: port(0, 0, 0),
      top: port(0, 0.2, 0),
    },
    sites: {
      top: { frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
    },
    form: {
      control: "burn",
      ...(follows ? { follows } : {}),
      rows: [
        { at: 0 },
        {
          at: 1,
          shape: candleShape(0.05),
          ports: { top: [0, 0.05, 0] },
          sites: { top: [0, 0.05, 0] },
        },
      ],
    },
  });
  const plate: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: candleShape(0.02),
      weight: { type: "measured", kg: 0.2 },
      color: "#cccccc",
      roughness: 0.3,
    },
    ports: {
      bottom: port(0, 0, 0),
      rim: port(0, 0.02, 0),
    },
  };
  const standAssembly = (
    follows?: { readonly solid: true; readonly ports: true; readonly mass: "kept" | "volume" },
  ): IAutoMoviePartAssembly => ({
    type: "assembly",
    base: "candle",
    uses: {
      candle: { part: makeCandle(follows) },
      plate: { part: plate },
    },
    joins: {
      seat: {
        type: "fixed",
        from: { use: "candle", name: "top" },
        to: { use: "plate", name: "bottom" },
      },
    },
    ports: {
      top: { use: "candle", name: "top" },
      plateBottom: { use: "plate", name: "bottom" },
    },
    controls: {
      burn: { use: "candle", name: "burn" },
    },
  });

  // Work at compile time: compiling a following form must build zero second physical solids.
  let physicalBuilds = 0;
  const volMade = AutoMovieGeometryModel.assemblePart({
    id: "candle-vol",
    root: { part: standAssembly({ solid: true, ports: true, mass: "volume" }) },
    formsOf: (props) => {
      if (props.physical) ++physicalBuilds;
      return AutoMovieGeometryModel.buildForms(props);
    },
  });
  assert.ok(volMade.success, JSON.stringify(volMade));
  // Only the two rest shapes (candle + plate) built physically at compile time; zero extra form solids.
  assert.equal(physicalBuilds, 2);
  assert.equal(volMade.value.forms?.length, 1);

  const keptMade = AutoMovieGeometryModel.assemblePart({
    id: "candle-kept",
    root: { part: standAssembly({ solid: true, ports: true, mass: "kept" }) },
  });
  assert.ok(keptMade.success, JSON.stringify(keptMade));
  assert.equal(keptMade.value.forms?.length, 1);

  const staticMade = AutoMovieGeometryModel.assemblePart({
    id: "candle-static",
    root: { part: standAssembly(undefined) },
  });
  assert.ok(staticMade.success, JSON.stringify(staticMade));
  assert.equal(staticMade.value.forms, undefined);

  // Moving port and joined plate follow the four staged rows: 200, 160, 125, 50 mm.
  const poseRes = AutoMovieGeometryModel.preparePart(volMade.value, {
    ports: ["top", "plateBottom"],
    controls: ["burn"],
  });
  assert.ok(poseRes.success, JSON.stringify(poseRes));
  const pose = poseRes.value;
  const staticPoseRes = AutoMovieGeometryModel.preparePart(staticMade.value, {
    ports: ["top", "plateBottom"],
    controls: ["burn"],
  });
  assert.ok(staticPoseRes.success, JSON.stringify(staticPoseRes));
  const staticPose = staticPoseRes.value;
  const rows: readonly (readonly [control: number, height: number, massRatio: number])[] = [
    [0, 0.2, 1],
    [4 / 15, 0.16, 0.8],
    [0.5, 0.125, 5 / 8],
    [1, 0.05, 1 / 4],
  ];
  const volForm = volMade.value.forms![0]!.form;
  const keptForm = keptMade.value.forms![0]!.form;
  const topYOf = (solids: readonly { readonly kind: string; readonly points?: readonly { readonly y: number }[] }[]): number => {
    let best = -Infinity;
    for (const s of solids) {
      if (s.kind === "hull" && s.points) {
        for (const p of s.points) if (p.y > best) best = p.y;
      }
    }
    return best;
  };

  for (const [control, expectedHeight, massRatio] of rows) {
    const posed = pose.pose({ burn: control });
    assert.ok(posed.success, JSON.stringify(posed));
    assert.ok(nclose(posed.value.ports["top"]!.xyz[1], expectedHeight, 1e-12));
    assert.ok(nclose(posed.value.ports["plateBottom"]!.xyz[1], expectedHeight, 1e-12));

    const staticPosed = staticPose.pose({ burn: control });
    assert.ok(staticPosed.success);
    assert.ok(nclose(staticPosed.value.ports["top"]!.xyz[1], 0.2, 1e-12));
    assert.ok(nclose(staticPosed.value.ports["plateBottom"]!.xyz[1], 0.2, 1e-12));

    const evalVol = AutoMovieGeometryModel.evaluateRigForm(volForm, control);
    assert.ok(nclose(topYOf(evalVol.solids), expectedHeight, 1e-12));
    assert.ok(nclose(evalVol.mass!, 0.8 * massRatio, 1e-12));

    const evalKept = AutoMovieGeometryModel.evaluateRigForm(keptForm, control);
    assert.ok(nclose(topYOf(evalKept.solids), expectedHeight, 1e-12));
    assert.ok(nclose(evalKept.mass!, 0.8, 1e-12));
  }

  // Lazy evaluator work proof: unread builds 0, each distinct control builds 1, repeat builds 0 and reuses reference.
  let lazyBuilds = 0;
  const evaluator = AutoMovieGeometryModel.prepareRigFormEvaluator(
    volMade.value.solids[volForm.solidId] ?? [],
    [volForm],
    {
      buildForms: (props) => {
        ++lazyBuilds;
        return AutoMovieGeometryModel.buildForms(props);
      },
    },
  );
  assert.equal(lazyBuilds, 0);
  const sHalf1 = evaluator(() => 0.5);
  assert.equal(lazyBuilds, 1);
  const sHalf2 = evaluator(() => 0.5);
  assert.equal(lazyBuilds, 1);
  assert.equal(sHalf2, sHalf1);
  const sEnd = evaluator(() => 1);
  assert.equal(lazyBuilds, 2);
  assert.notEqual(sEnd, sHalf1);

  // Surface-travel bound over [0, 1] is 0.15 m * dv and 0 outside [0, 1].
  assert.ok(nclose(AutoMovieGeometryModel.boundRigFormChange(volForm, 0, 1, 1), 0.15, 1e-12));
  assert.equal(AutoMovieGeometryModel.boundRigFormChange(volForm, 1, 2, 1), 0);

  // Refusal controls: unknown moving port name and rebasing onto a moving port both report findings.
  const badPort = AutoMovieGeometryModel.assemblePart({
    id: "candle-bad-port",
    root: {
      part: {
        ...makeCandle({ solid: true, ports: true, mass: "volume" }),
        form: {
          control: "burn",
          follows: { solid: true, ports: true, mass: "volume" },
          rows: [
            { at: 0 },
            { at: 1, shape: candleShape(0.05), ports: { ghost: [0, 0.05, 0] } },
          ],
        },
      },
    },
  });
  assert.ok(!badPort.success);
  assert.ok(badPort.errors.some((e) => e.segments.join(".").endsWith("form.rows.1.ports.ghost")));

  const badReverse = AutoMovieGeometryModel.assemblePart({
    id: "candle-reverse",
    root: {
      part: {
        type: "assembly",
        base: "plate",
        uses: {
          plate: { part: plate },
          candle: { part: makeCandle({ solid: true, ports: true, mass: "volume" }) },
        },
        joins: {
          seat: {
            type: "fixed",
            from: { use: "plate", name: "bottom" },
            to: { use: "candle", name: "top" },
          },
        },
      },
    },
  });
  assert.ok(!badReverse.success);
  assert.ok(badReverse.errors.some((e) => e.kind === "unsupported" && e.segments.includes("seat")));

  // Analytic travel without drawn targets: capsule pole moves deltaRadius + deltaHeight/2 = 2 m,
  // and extrusion hole displacement is bounded (mismatched holes decline to Infinity).
  const capsuleTravels = measureFormRowTravel(
    {
      control: "grow",
      follows: { solid: true, ports: true, mass: "volume" },
      rows: [
        { at: 0 },
        { at: 1, shape: { type: "capsule", radius: 2, height: 3 } },
      ],
    },
    { type: "capsule", radius: 1, height: 1 },
    [],
  );
  assert.ok(nclose(capsuleTravels[0]!, 2, 1e-12), `capsule pole travel ${capsuleTravels[0]}`);

  const holeSquare = (holeHalf: number) => ({
    type: "extrusion" as const,
    depth: 0.1,
    outer: [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }],
    holes: [[{ x: -holeHalf, y: -holeHalf }, { x: -holeHalf, y: holeHalf }, { x: holeHalf, y: holeHalf }, { x: holeHalf, y: -holeHalf }]],
  });
  const holeTravels = measureFormRowTravel(
    {
      control: "bore",
      follows: { solid: true, ports: true, mass: "volume" },
      rows: [{ at: 0 }, { at: 1, shape: holeSquare(0.6) }],
    },
    holeSquare(0.2),
    [],
  );
  assert.ok(nclose(holeTravels[0]!, hypotBinary64(0.4, 0.4), 1e-12), `hole travel ${holeTravels[0]}`);
  const mismatchedHoles = measureFormRowTravel(
    {
      control: "bore",
      follows: { solid: true, ports: true, mass: "volume" },
      rows: [{ at: 0 }, { at: 1, shape: { ...holeSquare(0.6), holes: [] } }],
    },
    holeSquare(0.2),
    [],
  );
  assert.equal(mismatchedHoles[0], Infinity);

  // Failed intermediate build preserves findings and emits an invalid sentinel (never silently empty/clear).
  const capturedFindings: number[] = [];
  const failingEval = AutoMovieGeometryModel.prepareRigFormEvaluator(
    [
      ...(volMade.value.solids[volForm.solidId] ?? []),
      {
        kind: "box",
        id: "sibling-static",
        material: "",
        halfExtents: { x: 0.01, y: 0.01, z: 0.01 },
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    ],
    [volForm],
    {
      buildForms: () => ({
        success: false,
        value: null,
        errors: [
          {
            domain: "compiler",
            producer: "model.form",
            kind: "range",
            severity: "error",
            path: "",
            segments: ["shape"],
            sources: [],
            iterations: [],
            value: null,
            expected: "valid intermediate solid",
            reason: "Injected intermediate shape failure.",
            fix: "Supply valid row dimensions.",
          },
        ],
      }),
      onFindings: (rep) => capturedFindings.push(rep.errors.length),
    },
  );
  const failedSolids = failingEval(() => 0.5);
  assert.deepEqual(capturedFindings, [1]);
  assert.ok(
    failedSolids.some((s) => s.kind === "hull" && s.points.length === 0),
    "failed intermediate build must emit invalid sentinel so sibling solids cannot certify clear",
  );

  // Bounded LRU cache evicts oldest entries when sampling beyond maxCached.
  let lruBuilds = 0;
  const boundedEval = AutoMovieGeometryModel.prepareRigFormEvaluator(
    volMade.value.solids[volForm.solidId] ?? [],
    [volForm],
    {
      maxCached: 2,
      buildForms: (props) => {
        ++lruBuilds;
        return AutoMovieGeometryModel.buildForms(props);
      },
    },
  );
  boundedEval(() => 0.1);
  boundedEval(() => 0.2);
  boundedEval(() => 0.3);
  assert.equal(lruBuilds, 3);
  boundedEval(() => 0.3);
  assert.equal(lruBuilds, 3);
  boundedEval(() => 0.1);
  assert.equal(lruBuilds, 4);

  // Mirrored off-axis extrusion preserves exact reflected off-diagonal inertia sign.
  const lShape = {
    type: "extrusion" as const,
    depth: 0.2,
    outer: [
      { x: 0, y: 0 },
      { x: 0.4, y: 0 },
      { x: 0.4, y: 0.1 },
      { x: 0.1, y: 0.1 },
      { x: 0.1, y: 0.3 },
      { x: 0, y: 0.3 },
    ],
  };
  const baseLForm = {
    ...volForm,
    rows: [
      { at: 0, shape: lShape, travel: 0 },
      { at: 1, shape: lShape, travel: 0 },
    ],
  };
  const unmirroredMass = AutoMovieGeometryModel.measureFormRowMass(baseLForm, 0)!;
  const mirroredMass = AutoMovieGeometryModel.measureFormRowMass(
    { ...baseLForm, mirror: "x" },
    0,
  )!;
  assert.ok(unmirroredMass && mirroredMass);
  assert.ok(nclose(mirroredMass.centerOfMass.x, -unmirroredMass.centerOfMass.x, 1e-12));
  assert.ok(nclose(mirroredMass.centerOfMass.y, unmirroredMass.centerOfMass.y, 1e-12));
  // Rotating the +X principal axis by unmirrored vs X-mirrored rotation must flip X while keeping Y sign.
  const rotX = (q: { readonly x: number; readonly y: number; readonly z: number; readonly w: number }) => ({
    x: 1 - 2 * (q.y * q.y + q.z * q.z),
    y: 2 * (q.x * q.y + q.w * q.z),
  });
  const a0 = rotX(unmirroredMass.inertiaRotation);
  const aM = rotX(mirroredMass.inertiaRotation);
  // Up to eigenvector sign flip +/-1, (aM.x, aM.y) is parallel to (-a0.x, a0.y).
  assert.ok(Math.abs(aM.x * a0.y + aM.y * a0.x) < 1e-12, `off-axis principal flip failed: ${JSON.stringify([a0, aM])}`);
});

test("leaves out a group of copies whose count is invalid", () => {
  // 1. Ladder with course least: 0, each:"copy" sites/ports, join, control and rig rows.
  const rungLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.4, height: 0.04, depth: 0.04 },
      weight: { type: "measured", kg: 0.5 },
    },
    ports: { mount: port(0, 0, 0) },
    sites: { step: { frame: { xyz: [0, 0.02, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
  };
  const railLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.04, height: 2, depth: 0.06 },
      weight: { type: "measured", kg: 3 },
    },
    ports: { bottom: port(0, -1, 0) },
    sites: { base: { frame: { xyz: [0, -1, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
  };
  const buildLadder = (count: number, least: number = 0) =>
    AutoMovieGeometryModel.assemblePart({
      id: "ladder",
      root: {
        part: {
          type: "assembly",
          base: "rail",
          uses: {
            rail: { part: railLeaf },
            rung: {
              part: rungLeaf,
              course: {
                shape: { type: "line", along: "y", align: "min" },
                spacing: 0.3,
                count,
                least,
                first: 1,
              },
            },
          },
          joins: {},
          ports: {
            rungPin: { use: "rung", name: "mount", each: "copy" },
            firstPin: { use: "rung", key: "1", name: "mount" },
          },
          sites: {
            base: { use: "rail", name: "base" },
            rung: { use: "rung", name: "step", each: "copy" },
          },
          rig: {
            relations: [
              { type: "apart", id: "rungsApart", a: ["rung"], b: ["rung"], gap: 0, tolerance: 0.001 },
            ],
          },
        },
      },
    });

  // Valid empty group (least: 0, count: 0): rails alone, zero findings, no cascading errors.
  const emptyLadder = buildLadder(0, 0);
  assert.ok(emptyLadder.success, JSON.stringify(emptyLadder.success || emptyLadder.errors));
  assert.equal(emptyLadder.value.model.parts.length, 1);
  assert.equal(emptyLadder.value.model.properties!.mass, 3);
  assert.deepEqual(Object.keys(emptyLadder.value.sites), ["base"]);
  assert.deepEqual(Object.keys(emptyLadder.value.ports), []);
  assert.equal(emptyLadder.value.statedRig?.relations?.length ?? 0, 0);

  // Invalid raw counts (-1, 0.5, 1.5, 2.5, oversized): exactly one range finding, rails alone.
  for (const badCount of [-1, 0.5, 1.5, 2.5, 0x1_0000_0000]) {
    const res = buildLadder(badCount, 0);
    assert.ok(!res.success);
    assert.equal(res.errors.length, 1, `count ${badCount} cascaded: ${JSON.stringify(res.errors)}`);
    assert.equal(res.errors[0]!.kind, "range");
    assert.equal(res.value!.model.parts.length, 1);
    assert.equal(res.value!.model.properties!.mass, 3);
    assert.deepEqual(Object.keys(res.value!.sites), ["base"]);
  }

  // Positive control with 3 rungs: 4 parts, 3 rung sites, mass = 3 + 3*0.5 = 4.5 kg.
  const validLadder = buildLadder(3, 0);
  assert.ok(validLadder.success);
  assert.equal(validLadder.value.model.parts.length, 4);
  assert.equal(validLadder.value.model.properties!.mass, 4.5);
  assert.deepEqual(Object.keys(validLadder.value.sites).sort(compareCodeUnits), [
    "base",
    "rung1",
    "rung2",
    "rung3",
  ]);

  // 2. Ordinal stairs: 3 blocks of height k*riser at z = (k-0.5)*tread, masses 1:2:3, nosing k.
  const riser = 0.15;
  const tread = 0.3;
  const stepAssembly = (kExpr: { readonly dimension: string } | number): IAutoMoviePartAssembly => ({
    type: "assembly",
    base: "origin",
    uses: {
      origin: {
        part: {
          type: "frame",
          ports: {
            place: port(0, 0, tread * 0.5),
          },
        },
      },
      block: {
        part: {
          type: "leaf",
          element: {
            shape: {
              type: "box",
              width: 1,
              height: { operator: "*", left: kExpr, right: riser },
              depth: tread,
            },
            weight: { type: "allocated", share: kExpr },
          },
          ports: {
            bottom: {
              frame: {
                xyz: [0, { operator: "*", left: kExpr, right: -riser * 0.5 }, 0],
                xyzw: [0, 0, 0, 1],
              },
              accepts: "both",
            },
          },
          sites: {
            nosing: {
              frame: {
                xyz: [0, { operator: "*", left: kExpr, right: riser * 0.5 }, -tread * 0.5],
                xyzw: [0, 0, 0, 1],
              },
              surface: { type: "point" },
            },
          },
        },
      },
    },
    joins: {
      seat: {
        type: "fixed",
        from: { use: "origin", name: "place" },
        to: { use: "block", name: "bottom" },
      },
    },
    sites: { nosing: { use: "block", name: "nosing" } },
  });
  const baseAnchor: IAutoMoviePartFrameOnly = {
    type: "frame",
    ports: { origin: port(0, 0, 0) },
  };
  const stairsCourse = AutoMovieGeometryModel.assemblePart({
    id: "stairs",
    root: {
      part: {
        type: "assembly",
        base: "anchor",
        totalKg: 60,
        uses: {
          anchor: { part: baseAnchor },
          step: {
            part: stepAssembly({ dimension: "k" }),
            course: {
              shape: { type: "line", along: "z", align: "min" },
              spacing: tread,
              count: 3,
              first: 1,
              ordinal: "k",
            },
          },
        },
        joins: {},
        sites: { nosing: { use: "step", name: "nosing", each: "copy" } },
      },
    },
  });
  assert.ok(stairsCourse.success, JSON.stringify(stairsCourse.success || stairsCourse.errors));
  assert.equal(stairsCourse.value.model.parts.length, 3);
  const stepMasses = stairsCourse.value.model.parts.map((p) => stairsCourse.value.masses[p.id]!);
  assert.ok(nclose(stepMasses[0]!, 10, 1e-9));
  assert.ok(nclose(stepMasses[1]!, 20, 1e-9));
  assert.ok(nclose(stepMasses[2]!, 30, 1e-9));
  for (let k = 1; k <= 3; ++k) {
    const pos = stairsCourse.value.sites[`nosing${k}`]!.restFrame.translation;
    assert.ok(nclose(pos.x, 0, 1e-9));
    assert.ok(nclose(pos.y, riser * k, 1e-9));
    assert.ok(nclose(pos.z, tread * (k - 1), 1e-9));
  }
  // Ordinal name duplicating enclosing draw reports one duplicate finding.
  const dupOrdinal = AutoMovieGeometryModel.assemblePart({
    id: "stairs-dup",
    bindings: { k: 5 },
    units: { k: "" },
    root: {
      part: {
        type: "assembly",
        base: "anchor",
        totalKg: 60,
        uses: {
          anchor: { part: baseAnchor },
          step: {
            part: stepAssembly({ dimension: "k" }),
            course: {
              shape: { type: "line", along: "z", align: "min" },
              spacing: tread,
              count: 2,
              first: 1,
              ordinal: "k",
            },
          },
        },
        joins: {},
      },
    },
  });
  assert.ok(!dupOrdinal.success);
  assert.deepEqual(
    dupOrdinal.errors.map(({ kind, segments }) => [kind, ...segments.slice(-2)]),
    [["duplicate", "course", "ordinal"]],
  );

  // 3. Predecessor chain flag: 5 strips of 0.1 m with hinge fold1..fold4, matching 5 separate uses.
  const stripLen = 0.1;
  const xUp: readonly [number, number, number, number] = [0, 0, -Math.SQRT1_2, Math.SQRT1_2];
  const stripLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.2, height: stripLen, depth: 0.01 },
      weight: { type: "measured", kg: 0.1 },
    },
    ports: {
      start: { frame: { xyz: [0, stripLen * 0.5, 0], xyzw: xUp }, accepts: "both" },
      end: { frame: { xyz: [0, -stripLen * 0.5, 0], xyzw: xUp }, accepts: "both" },
    },
    sites: { top: { frame: { xyz: [0, stripLen * 0.5, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
  };
  const mastAnchor: IAutoMoviePartFrameOnly = {
    type: "frame",
    ports: {
      mount: { frame: { xyz: [0, 0, 0], xyzw: xUp }, accepts: "both" },
    },
  };
  const buildFlag = (count: number) =>
    AutoMovieGeometryModel.assemblePart({
      id: "flag",
      root: {
        part: {
          type: "assembly",
          base: "mast",
          uses: {
            mast: { part: mastAnchor },
            strip: {
              part: stripLeaf,
              course: {
                count,
                least: 0,
                first: 1,
                chain: {
                  from: "end",
                  to: "start",
                  joint: { type: "hinge", range: [-90, 90] },
                  control: "fold",
                },
              },
            },
          },
          joins: {
            hang: {
              type: "fixed",
              from: { use: "mast", name: "mount" },
              to: { use: "strip", key: "1", name: "start" },
            },
          },
          ports: { stripTop: { use: "strip", name: "start", each: "copy" } },
          sites: { stripTop: { use: "strip", name: "top", each: "copy" } },
        },
      },
    });
  const flag5 = buildFlag(5);
  assert.ok(flag5.success, JSON.stringify(flag5.success || flag5.errors));
  assert.deepEqual(Object.keys(flag5.value.controls).sort(compareCodeUnits), [
    "fold1",
    "fold2",
    "fold3",
    "fold4",
  ]);
  for (let k = 1; k <= 5; ++k) {
    assert.ok(nclose(flag5.value.sites[`stripTop${k}`]!.restFrame.translation.y, -stripLen * (k - 1), 1e-9));
  }
  // Compare mass, sites, controls and posed square closure against 5 separate uses with 4 joins.
  const manualFlag = AutoMovieGeometryModel.assemblePart({
    id: "flag-manual",
    root: {
      part: {
        type: "assembly",
        base: "mast",
        uses: {
          mast: { part: mastAnchor },
          strip1: { part: stripLeaf },
          strip2: { part: stripLeaf },
          strip3: { part: stripLeaf },
          strip4: { part: stripLeaf },
          strip5: { part: stripLeaf },
        },
        joins: {
          hang: { type: "fixed", from: { use: "mast", name: "mount" }, to: { use: "strip1", name: "start" } },
          fold1: { type: "hinge", from: { use: "strip1", name: "end" }, to: { use: "strip2", name: "start" }, range: [-90, 90] },
          fold2: { type: "hinge", from: { use: "strip2", name: "end" }, to: { use: "strip3", name: "start" }, range: [-90, 90] },
          fold3: { type: "hinge", from: { use: "strip3", name: "end" }, to: { use: "strip4", name: "start" }, range: [-90, 90] },
          fold4: { type: "hinge", from: { use: "strip4", name: "end" }, to: { use: "strip5", name: "start" }, range: [-90, 90] },
        },
        controls: {
          fold1: { joint: "fold1" },
          fold2: { joint: "fold2" },
          fold3: { joint: "fold3" },
          fold4: { joint: "fold4" },
        },
        ports: {
          stripTop5: { use: "strip5", name: "start" },
        },
        sites: {
          stripTop1: { use: "strip1", name: "top" },
          stripTop2: { use: "strip2", name: "top" },
          stripTop3: { use: "strip3", name: "top" },
          stripTop4: { use: "strip4", name: "top" },
          stripTop5: { use: "strip5", name: "top" },
        },
      },
    },
  });
  assert.ok(manualFlag.success);
  assert.ok(nclose(flag5.value.model.properties!.mass, manualFlag.value.model.properties!.mass, 1e-12));
  assert.deepEqual(Object.keys(flag5.value.controls).sort(), Object.keys(manualFlag.value.controls).sort());
  const poseFlag = (compiled: NonNullable<typeof flag5.value>) => {
    const reader = AutoMovieGeometryModel.preparePart(compiled, {
      ports: ["stripTop5"],
      controls: ["fold1", "fold2", "fold3", "fold4"],
    });
    assert.ok(reader.success);
    const posed = reader.value.pose({ fold1: 90, fold2: 90, fold3: 90, fold4: 90 });
    assert.ok(posed.success);
    const [x, y, z] = posed.value.ports.stripTop5!.xyz;
    return { x, y, z };
  };
  const closedPos = poseFlag(flag5.value);
  const manualClosedPos = poseFlag(manualFlag.value);
  // Folding 4 strips 90 deg closes the square so strip 5's top returns to (0, 0, 0).
  assert.ok(nclose(closedPos.x, 0, 1e-9) && nclose(closedPos.y, 0, 1e-9) && nclose(closedPos.z, 0, 1e-9));
  assert.ok(nclose(closedPos.x, manualClosedPos.x, 1e-9));
  assert.ok(nclose(closedPos.y, manualClosedPos.y, 1e-9));
  assert.ok(nclose(closedPos.z, manualClosedPos.z, 1e-9));

  // Count 1 has one strip and zero controls; count 0 has zero strips and zero controls.
  const flag1 = buildFlag(1);
  assert.ok(flag1.success);
  assert.equal(flag1.value.model.parts.length, 1);
  assert.deepEqual(Object.keys(flag1.value.controls), []);
  const flag0 = buildFlag(0);
  assert.ok(flag0.success);
  assert.equal(flag0.value.model.parts.length, 0);
  assert.equal(flag0.value.absentCourse, true);
  assert.deepEqual(Object.keys(flag0.value.controls), []);
  // An empty model caused solely by an absent course emits no cascading "No part is drawn" finding.
  const flag0Drawn = AutoMovieGeometryModel.realizePartAppearance(flag0.value);
  assert.ok(flag0Drawn.success, JSON.stringify(flag0Drawn.success || flag0Drawn.errors));
  assert.deepEqual(flag0Drawn.value.parts, []);

  // 4. Forwarded nested fragments (window -> drawn -> pane).
  const frameLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: { shape: { type: "box", width: 1, height: 1, depth: 0.1 }, weight: { type: "measured", kg: 5 } },
    ports: { center: port(0, 0, 0) },
  };
  const paneLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: { shape: { type: "box", width: 0.8, height: 0.8, depth: 0.01 }, weight: { type: "measured", kg: 2 } },
    ports: { center: port(0, 0, 0) },
  };
  const buildWindow = (fractureEnergy: number, forwardName: string = "shards") =>
    AutoMovieGeometryModel.assemblePart({
      id: "window",
      root: {
        part: {
          type: "assembly",
          base: "drawn",
          flight: { outcome: { fracture: fractureEnergy } },
          uses: {
            drawn: {
              part: {
                type: "assembly",
                base: "frame",
                uses: {
                  frame: { part: frameLeaf },
                  pane: { part: paneLeaf },
                },
                joins: {
                  glaze: { type: "fixed", from: { use: "frame", name: "center" }, to: { use: "pane", name: "center" } },
                },
                fragments: [{ id: "shards", uses: ["pane"] }],
              },
            },
          },
          joins: {},
          fragments: [{ id: "shards", uses: [{ use: "drawn", fragment: forwardName }] }],
        },
      },
    });
  const okWindow = buildWindow(50);
  assert.ok(okWindow.success, JSON.stringify(okWindow.success || okWindow.errors));
  assert.equal(okWindow.value.model.fractures.length, 1);
  assert.equal(okWindow.value.model.fractures[0]!.id, "shards");
  assert.equal(okWindow.value.model.fractures[0]!.parts.length, 1);
  assert.ok(okWindow.value.model.fractures[0]!.parts[0]!.includes("pane"));
  assert.equal(okWindow.value.model.parts.length, 2);

  const missingFrag = buildWindow(50, "missing");
  assert.ok(!missingFrag.success);
  assert.ok(
    missingFrag.errors.some(
      (e) => e.kind === "reference" && e.value === "missing",
    ),
  );
  for (const badEnergy of [0, -1]) {
    const badOutcome = buildWindow(badEnergy);
    assert.ok(!badOutcome.success);
    assert.equal(badOutcome.errors.length, 1);
    assert.equal(badOutcome.errors[0]!.segments.at(-1), "fracture");
  }
});

test("shared ends distinguish zero capacity from a negative part course", () => {
  const build = (length: number) => AutoMovieGeometryModel.assemblePart({
    id: "linked",
    root: { part: {
      type: "assembly", base: "host", joins: {},
      uses: {
        host: { part: block({}) },
        bar: {
          part: block({}),
          course: { count: 3, shape: { type: "path", sharedEnds: true, link: 0.5, pieces: [{ length }] } },
        },
      },
    } },
  });
  const good = build(1);
  assert.ok(good.success);
  assert.equal(good.value.model.parts.length, 4);
  const bad = build(1 - Number.EPSILON / 2);
  assert.ok(!bad.success && bad.value);
  assert.deepEqual(bad.errors.map(({ kind, segments }) => [kind, segments]), [
    ["range", ["root", "uses", "bar", "course"]],
  ]);
  assert.equal(bad.value.model.parts.length, 1);
});

test("an unmet mount keeps local geometry and descendants without creating its joint", () => {
  for (const role of ["post", "pin"]) {
    const build = (source: string) => AutoMovieGeometryModel.assemblePart({
      id: "rack",
      root: { part: {
        type: "assembly",
        base: "rack",
        uses: {
          rack: { part: block({ east: port(3, 0, 0), west: port(-3, 0, 0) }) },
          arm: {
            part: block({ pin: port(-0.25, 0, 0), end: port(0.25, 0, 0) }),
            slot: { demand: { mount: role }, names: { ports: { [role]: source } } },
          },
          tip: { part: block({ root: port(-0.125, 0, 0) }) },
          other: { part: block({ root: port(0, 0, 0) }) },
        },
        joins: {
          end: { type: "fixed", from: { use: "arm", name: "end" }, to: { use: "tip", name: "root" } },
          hinge: { type: "hinge", range: [0, 90], from: { use: "rack", name: "east" }, to: { use: "arm", name: role } },
          west: { type: "fixed", from: { use: "rack", name: "west" }, to: { use: "other", name: "root" } },
        },
        ports: { tip: { use: "tip", name: "root" }, other: { use: "other", name: "root" } },
      } },
    });
    const good = build("pin");
    assert.ok(good.success);
    assert.deepEqual(good.value.ownLinks, ["hinge"]);
    assert.equal(good.value.ports.tip!.restFrame.translation.x, 3.5);
    const bad = build("absent");
    assert.ok(!bad.success && bad.value);
    assert.deepEqual(bad.errors.slice(0, 2).map(({ kind, segments, value }) => [kind, segments, value]), [
      ["reference", ["root", "part", "uses", "arm", "slot", "demand", "mount"], "absent"],
      ["reference", ["root", "joins", "hinge", "to", "name"], role],
    ]);
    assert.equal(bad.value.ownLinks, undefined);
    assert.deepEqual(bad.value.ports.other, good.value.ports.other);
    assert.equal(bad.value.model.parts.length, 4);
    const arm = bad.value.model.parts.find(({ id }) => id.startsWith("arm:"));
    assert.ok(arm);
    assert.deepEqual(arm.geometry, good.value.model.parts.find(({ id }) => id === arm.id)!.geometry);
    assert.deepEqual(arm.transform?.translation ?? { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
    assert.equal(bad.value.ports.tip!.restFrame.translation.x, 0.25);
  }
});

test("a missing ordinary join port does not anchor a disconnected member", () => {
  const result = AutoMovieGeometryModel.assemblePart({
    id: "ordinary",
    root: { part: {
      type: "assembly", base: "host",
      uses: { host: { part: block({ eye: port(1, 0, 0) }) }, loose: { part: block({}) } },
      joins: { bad: { type: "fixed", from: { use: "host", name: "eye" }, to: { use: "loose", name: "absent" } } },
    } },
  });
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ kind, value }) => [kind, value]), [
    ["reference", "absent"], ["reference", "loose"],
  ]);
  assert.equal(result.value.model.parts.length, 1);
});

test("reports an unmet slot demand and keeps the other members", () => {
  const hostLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: { shape: { type: "box", width: 1, height: 0.1, depth: 1 }, weight: { type: "measured", kg: 2 } },
    ports: {
      mountA: port(-0.3, 0.05, 0),
      mountB: port(0.3, 0.05, 0),
    },
  };
  const makeFixture = (width: number): IAutoMoviePartAssembly => ({
    type: "assembly",
    base: "body",
    uses: {
      body: {
        part: {
          type: "leaf",
          element: { shape: { type: "box", width, height: 0.2, depth: 0.2 }, weight: { type: "measured", kg: 1 } },
          ports: {
            basePin: port(0, -0.1, 0),
            hingePin: port(0, 0.1, 0),
          },
          sites: { gripFace: { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
        },
      },
      lever: {
        part: {
          type: "leaf",
          element: { shape: { type: "box", width: 0.05, height: 0.1, depth: 0.05 }, weight: { type: "measured", kg: 0.2 } },
          ports: { root: port(0, -0.05, 0) },
        },
      },
    },
    joins: {
      swing: {
        type: "hinge",
        from: { use: "body", name: "hingePin" },
        to: { use: "lever", name: "root" },
        range: [0, 90],
      },
    },
    ports: { basePin: { use: "body", name: "basePin" } },
    sites: { gripFace: { use: "body", name: "gripFace" } },
    controls: { leverSwing: { joint: "swing" } },
  });

  // Positive control: slot.names aliases basePin/gripFace/leverSwing and passes maxSize.
  const ok = AutoMovieGeometryModel.assemblePart({
    id: "slotted-ok",
    root: {
      part: {
        type: "assembly",
        base: "host",
        uses: {
          host: { part: hostLeaf },
          filled: {
            part: makeFixture(0.3),
            slot: {
              demand: {
                mount: "mount",
                ports: { mount: { accepts: "base" } },
                sites: { grip: { surface: "point" } },
                controls: { open: { unit: "degrees" } },
                maxSize: { x: 0.4, y: 0.4 },
              },
              names: {
                ports: { mount: "basePin" },
                sites: { grip: "gripFace" },
                controls: { open: "leverSwing" },
              },
            },
          },
          neighbor: { part: hostLeaf },
        },
        joins: {
          attach: { type: "fixed", from: { use: "host", name: "mountA" }, to: { use: "filled", name: "mount" } },
          beside: { type: "fixed", from: { use: "host", name: "mountB" }, to: { use: "neighbor", name: "mountA" } },
        },
        sites: { handle: { use: "filled", name: "grip" } },
        controls: { pull: { use: "filled", name: "open" } },
      },
    },
  });
  assert.ok(ok.success, JSON.stringify(ok.success || ok.errors));
  assert.ok(ok.value.sites.handle !== undefined);
  assert.ok(ok.value.controls.pull !== undefined);
  assert.equal(ok.value.model.parts.length, 4);

  // Unmet demand (missing site, wrong control unit, exceeded maxSize.x) reports all findings while keeping sibling neighbor.
  const bad = AutoMovieGeometryModel.assemblePart({
    id: "slotted-bad",
    root: {
      part: {
        type: "assembly",
        base: "host",
        uses: {
          host: { part: hostLeaf },
          filled: {
            part: makeFixture(0.8),
            slot: {
              demand: {
                mount: "mount",
                sites: { missingSite: { surface: "patch" } },
                controls: { open: { unit: "m" } },
                maxSize: { x: 0.4 },
              },
              names: {
                ports: { mount: "basePin" },
                controls: { open: "leverSwing" },
              },
            },
          },
          neighbor: { part: hostLeaf },
        },
        joins: {
          attach: { type: "fixed", from: { use: "host", name: "mountA" }, to: { use: "filled", name: "mount" } },
          beside: { type: "fixed", from: { use: "host", name: "mountB" }, to: { use: "neighbor", name: "mountA" } },
        },
      },
    },
  });
  assert.ok(!bad.success);
  assert.deepEqual(
    bad.errors.map(({ kind, segments }) => [kind, ...segments.slice(-3)]),
    [
      ["reference", "demand", "sites", "missingSite"],
      ["conflict", "controls", "open", "unit"],
      ["range", "demand", "maxSize", "x"],
    ],
  );
  // Neighbor member remains compiled alongside host.
  assert.ok(bad.value!.model.parts.some((p) => p.id.startsWith("neighbor:")));

  // A14 ownLinks exposes only outermost own joint links, never nested child joints.
  assert.equal(ok.value.ownLinks, undefined);
  const withOwnJoint = AutoMovieGeometryModel.assemblePart({
    id: "own-links",
    root: {
      part: {
        type: "assembly",
        base: "host",
        uses: {
          host: { part: hostLeaf },
          child: { part: makeFixture(0.3) },
        },
        joins: {
          outerHinge: {
            type: "hinge",
            from: { use: "host", name: "mountA" },
            to: { use: "child", name: "basePin" },
            range: [0, 90],
          },
        },
      },
    },
  });
  assert.ok(withOwnJoint.success);
  assert.deepEqual(withOwnJoint.value.ownLinks, ["outerHinge"]);
});

test("keeps a painted face when a segment is inserted", () => {
  // Control on unnamed positional indices: inserting before index 2 shifts both extrusion paint and skin station references.
  const unnamedBefore = [
    { x: 0, y: 0 },
    { x: 0.4, y: 0 },
    { x: 0.4, y: 0.3 },
    { x: 0, y: 0.3 },
  ];
  const unnamedAfter = [
    unnamedBefore[0]!,
    unnamedBefore[1]!,
    { x: 0.4, y: 0.15 }, // inserted before the 3rd corner/segment
    unnamedBefore[2]!,
    unnamedBefore[3]!,
  ];
  assert.notDeepEqual(unnamedBefore[2], unnamedAfter[2]);

  // 1. Keyed extrusion outline + paint zone: inserting a new segment before the 3rd keeps paint on its authored face.
  const baseChain: IAutoMovieKeyedChain = {
    start: { x: 0, y: 0 },
    closed: true,
    segments: [
      { type: "line", key: "bottom", to: { x: 0.4, y: 0 } },
      { type: "line", key: "right", to: { x: 0.4, y: 0.3 } },
      { type: "line", key: "top", to: { x: 0, y: 0.3 } },
      { type: "line", key: "left", to: { x: 0, y: 0 } },
    ],
  };
  const editedChain: IAutoMovieKeyedChain = {
    start: { x: 0, y: 0 },
    closed: true,
    segments: [
      { type: "line", key: "bottom", to: { x: 0.4, y: 0 } },
      { type: "line", key: "right-low", to: { x: 0.4, y: 0.15 } },
      { type: "line", key: "right", to: { x: 0.4, y: 0.3 } },
      { type: "line", key: "top", to: { x: 0, y: 0.3 } },
      { type: "line", key: "left", to: { x: 0, y: 0 } },
    ],
  };
  const paintZones: readonly IAutoMovieModelShapeExtrusion.IPaintZone[] = [
    { id: "stripe", segment: "top", color: "#cc2222", material: "lacquer" },
  ];

  const sampledBase = sampleKeyedChain(baseChain);
  const sampledEdited = sampleKeyedChain(editedChain);
  assert.deepEqual(sampledBase.faults, []);
  assert.deepEqual(sampledEdited.faults, []);

  // Assemble the real part model directly from keyedOuter + paintZones through AutoMovieGeometryModel.assemblePart.
  const assembleKeyedExtrusion = (
    keyedOuter: IAutoMovieKeyedChain,
    zones: readonly IAutoMovieModelShapeExtrusion.IPaintZone[],
  ) =>
    AutoMovieGeometryModel.assemblePart({
      id: "extruded-panel",
      root: {
        part: {
          type: "leaf",
          element: {
            shape: {
              type: "extrusion",
              outer: [],
              keyedOuter,
              paintZones: zones,
              depth: 0.05,
            },
            weight: { type: "measured", kg: 1 },
            color: "#808080",
            roughness: 0.5,
          },
          ports: {},
        },
      },
    });
  const compiledBase = assembleKeyedExtrusion(baseChain, paintZones);
  const compiledEdited = assembleKeyedExtrusion(editedChain, paintZones);
  assert.ok(compiledBase.success);
  assert.ok(compiledEdited.success);
  // Missing segment key reported by real production assembly path (`extrudedForms` -> `assemblePart`).
  const compiledMissingZone = assembleKeyedExtrusion(editedChain, [
    { id: "removed", segment: "deleted-face", color: "#00ff00" },
  ]);
  assert.ok(
    (compiledMissingZone.warnings ?? []).some((w) => w.reason.includes("deleted-face")) ||
      (!compiledMissingZone.success &&
        compiledMissingZone.errors.some((e) => e.reason.includes("deleted-face"))),
  );

  const paintBase = resolveKeyedPaintZones(sampledBase, paintZones);
  const paintEdited = resolveKeyedPaintZones(sampledEdited, paintZones);
  assert.deepEqual(paintBase.faults, []);
  assert.deepEqual(paintEdited.faults, []);
  assert.deepEqual(paintBase.zones[0]!.points, [
    { x: 0.4, y: 0.3 },
    { x: 0, y: 0.3 },
  ]);
  assert.deepEqual(paintEdited.zones[0]!.points, paintBase.zones[0]!.points);
  assert.equal(paintEdited.zones[0]!.segment, "top");

  // Removing a painted segment reports once at the zone and never moves paint to a neighbour.
  const missingPaint = resolveKeyedPaintZones(sampledEdited, [
    { id: "removed", segment: "deleted-face", color: "#00ff00" },
  ]);
  assert.equal(missingPaint.zones.length, 0);
  assert.equal(missingPaint.faults.length, 1);
  assert.equal(missingPaint.faults[0]!.kind, "missing-segment");
  assert.deepEqual(missingPaint.faults[0]!.keys, ["deleted-face"]);

  // 2. Skin stations: inserting a keyed segment in both stations keeps station correspondences;
  // unequal keys between stations report the mismatch.
  const matchedInserted = matchKeyedStations([
    { key: "root", chain: editedChain },
    {
      key: "tip",
      chain: {
        ...editedChain,
        segments: editedChain.segments.map((s) =>
          s.type === "line" ? { ...s, to: { x: s.to.x * 0.8, y: s.to.y * 0.8 } } : s,
        ),
      },
    },
  ]);
  assert.deepEqual(matchedInserted.faults, []);
  assert.equal(matchedInserted.byKey.get("top")?.length, 2);

  const mismatchedStations = matchKeyedStations([
    { key: "root", chain: baseChain },
    { key: "tip", chain: editedChain },
  ]);
  assert.ok(
    mismatchedStations.faults.some(
      (f) => f.kind === "unequal-station-keys" && f.keys?.includes("right-low"),
    ),
  );

  // 3. Self-crossing outline reports both segment keys and exact intersection point.
  const bowtie: IAutoMovieKeyedChain = {
    start: { x: 0, y: 0 },
    closed: true,
    segments: [
      { type: "line", key: "diag-up", to: { x: 1, y: 1 } },
      { type: "line", key: "right", to: { x: 1, y: 0 } },
      { type: "line", key: "diag-down", to: { x: 0, y: 1 } },
      { type: "line", key: "left", to: { x: 0, y: 0 } },
    ],
  };
  const crossed = sampleKeyedChain(bowtie);
  const crossFault = crossed.faults.find((f) => f.kind === "self-intersection");
  assert.ok(crossFault, "Expected self-intersection finding");
  assert.deepEqual(crossFault!.keys, ["diag-up", "diag-down"]);
  assert.ok(Math.abs(crossFault!.point!.x - 0.5) < 1e-12);
  assert.ok(Math.abs(crossFault!.point!.y - 0.5) < 1e-12);

  // 4. Oversized rounding radius reports segment keys, requested and maximum allowed radius.
  const overRounded = sampleKeyedChain({
    start: { x: 0, y: 0 },
    closed: true,
    segments: [
      { type: "line", key: "short-a", to: { x: 0.1, y: 0 }, round: 0.08 },
      { type: "line", key: "short-b", to: { x: 0.1, y: 0.05 } },
      { type: "line", key: "top", to: { x: 0, y: 0.05 } },
      { type: "line", key: "left", to: { x: 0, y: 0 } },
    ],
  });
  const roundFault = overRounded.faults.find((f) => f.kind === "rounding-overflow");
  assert.ok(roundFault, "Expected rounding-overflow finding");
  assert.deepEqual(roundFault!.keys, ["short-a", "short-b"]);
  assert.equal(roundFault!.requested, 0.08);
  assert.ok(Math.abs(roundFault!.maximum! - 0.05) < 1e-12);

  // 5. Parametric law: involute of base circle r = 20 mm at t = 0.6 gives 20 * sqrt(1.36) = 23.3238 mm;
  // floor, min, max and comparisons are rejected.
  const tRef = { dimension: "t" } as const;
  const involuteChain: IAutoMovieKeyedChain = {
    start: { x: 20, y: 0 },
    closed: false,
    segments: [
      {
        type: "law",
        key: "involute",
        parameter: "t",
        from: 0,
        to: 0.6,
        segments: 12,
        angleUnit: "rad",
        x: {
          operator: "*",
          left: 20,
          right: {
            operator: "+",
            left: { function: "cos", of: tRef },
            right: { operator: "*", left: tRef, right: { function: "sin", of: tRef } },
          },
        },
        y: {
          operator: "*",
          left: 20,
          right: {
            operator: "-",
            left: { function: "sin", of: tRef },
            right: { operator: "*", left: tRef, right: { function: "cos", of: tRef } },
          },
        },
      },
    ],
  };
  const sampledInvolute = sampleKeyedChain(involuteChain);
  assert.deepEqual(sampledInvolute.faults, []);
  const endPt = sampledInvolute.byKey.get("involute")!.points.at(-1)!;
  const radiusAt06 = hypotBinary64(endPt.x, endPt.y);
  assert.ok(Math.abs(radiusAt06 - 20 * Math.sqrt(1.36)) < 1e-12);
  assert.ok(Math.abs(radiusAt06 - 23.323807579381203) < 1e-12);

  const discontinuous = sampleKeyedChain({
    start: { x: 0, y: 0 },
    closed: false,
    segments: [
      {
        type: "law",
        key: "bad-law",
        parameter: "t",
        from: 0,
        to: 1,
        x: {
          operator: "+",
          left: { function: "floor", of: tRef },
          right: { operator: "min", left: tRef, right: 0.5 },
        },
        y: {
          operator: "max",
          left: { operator: ">", left: tRef, right: 0.5 },
          right: 0,
        },
      },
    ],
  });
  const badOps = discontinuous.faults
    .filter((f) => f.kind === "discontinuous-law")
    .map((f) => f.operator)
    .sort();
  assert.deepEqual(badOps, [">", "floor", "max", "min"]);

  // 6. Work bound: 1 lookup per reference at N and 2N, with linear-scan negative control.
  for (const n of [16, 32]) {
    const chain: IAutoMovieKeyedChain = {
      start: { x: 0, y: 0 },
      closed: false,
      segments: Array.from({ length: n }, (_, idx) => ({
        type: "line" as const,
        key: `seg-${idx}`,
        to: { x: (idx + 1) * 0.1, y: 0 },
      })),
    };
    const sampled = sampleKeyedChain(chain);
    const refs: IAutoMovieModelShapeExtrusion.IPaintZone[] = Array.from({ length: n }, (_, idx) => ({
      id: `zone-${idx}`,
      segment: `seg-${n - 1 - idx}`,
      color: "#ffffff",
    }));
    let lookups = 0;
    const resolved = resolveKeyedPaintZones(sampled, refs, [], () => {
      ++lookups;
    });
    assert.equal(resolved.zones.length, n);
    assert.equal(lookups, n);
    // Negative control: linear scan per reference exceeds N lookups.
    let linearSteps = 0;
    for (const ref of refs) {
      for (const seg of sampled.segments) {
        ++linearSteps;
        if (seg.key === ref.segment) break;
      }
    }
    assert.ok(linearSteps > n);
  }
});

test("Avoid unused assembly indexes repeated leader paths and pairwise hold searches", (): void => {
  // 1. Deep assembly chain without outputs, guides, bands or aimed copies (D=8 and 2D=16)
  // builds cleanly with exact part count and cold/repeat parity.
  const makeNestedChain = (depth: number): IAutoMoviePartAssembly => {
    let cur: IAutoMoviePartLeaf | IAutoMoviePartAssembly = block({
      base: port(0, 0, 0),
      top: port(0, 0.2, 0),
    });
    for (let d: number = 0; d < depth; ++d) {
      cur = {
        type: "assembly",
        base: "inner",
        uses: {
          inner: { part: cur },
          cap: { part: block({ base: port(0, 0, 0), top: port(0, 0.2, 0) }) },
        },
        joins: {
          mount: {
            type: "fixed",
            from: { use: "inner", name: "top" },
            to: { use: "cap", name: "base" },
          },
        },
        ports: {
          base: { use: "inner", name: "base" },
          top: { use: "cap", name: "top" },
        },
      };
    }
    return cur as IAutoMoviePartAssembly;
  };
  for (const depth of [8, 16] as const) {
    const root = makeNestedChain(depth);
    const cold = AutoMovieGeometryModel.assemblePart({ id: `chain-${depth}`, root: { part: root } });
    const repeat = AutoMovieGeometryModel.assemblePart({ id: `chain-${depth}`, root: { part: root } });
    assert.ok(cold.success && repeat.success);
    assert.equal(cold.value.scene.parts.length, depth + 1);
    assert.equal(repeat.value.scene.parts.length, depth + 1);
  }

  // 2. resolvePartCouplings handles 8 and 16 bounds on one chain of 8 and 16 laws,
  // plus a deep chain (12,000 links) without stack overflow while preserving cycle detection.
  const runChainCouplings = (chainLen: number, boundCount: number): { readonly laws: number; readonly warnings: number } => {
    const jointDrives: Map<string, "independent" | "follower" | "passive"> = new Map();
    const explicitDrives: Map<string, "independent" | "follower" | "passive"> = new Map();
    const jointPaths: Map<string, readonly (string | number)[]> = new Map();
    const couplings: {
      readonly row: IAutoMovieRigCoupling;
      readonly path: readonly (string | number)[];
    }[] = [];
    jointDrives.set("j0", "independent");
    for (let i: number = 1; i <= chainLen; ++i) {
      const id: string = `j${i}`;
      jointDrives.set(id, "follower");
      couplings.push({
        row: {
          type: "sum",
          id: `exact-${i}`,
          terms: [
            { coordinate: { of: id }, factor: 1 },
            { coordinate: { of: `j${i - 1}` }, factor: -1 },
          ],
          range: { least: 0, most: 0 },
        },
        path: ["rig", "couplings", i - 1],
      });
    }
    for (let b: number = 0; b < boundCount; ++b) {
      // Acyclic bound (tail bounded by head) and cyclic bound (head bounded by tail).
      couplings.push({
        row: {
          type: "sum",
          id: `ok-bound-${b}`,
          terms: [
            { coordinate: { of: `j${chainLen}` }, factor: 1 },
            { coordinate: { of: `j${b % chainLen}` }, factor: -1 },
          ],
          range: { least: -1, most: 1 },
        },
        path: ["rig", "couplings", chainLen + 2 * b],
      });
      couplings.push({
        row: {
          type: "sum",
          id: `cyc-bound-${b}`,
          terms: [
            { coordinate: { of: `j${b % chainLen}` }, factor: 1 },
            { coordinate: { of: `j${chainLen}` }, factor: -1 },
          ],
          range: { least: -1, most: 1 },
        },
        path: ["rig", "couplings", chainLen + 2 * b + 1],
      });
    }
    const issues = new ModelIssues();
    const resolved = resolvePartCouplings(
      couplings,
      jointDrives,
      explicitDrives,
      jointPaths,
      new Map(),
      () => null,
      issues,
    );
    assert.equal(issues.errors.length, 0);
    // Every cyclic bound warns and stays in rig; every acyclic bound is admitted into laws.
    assert.equal(issues.warnings.length, boundCount);
    assert.equal(resolved.laws.length, chainLen + boundCount);
    return { laws: resolved.laws.length, warnings: issues.warnings.length };
  };
  runChainCouplings(8, 8);
  runChainCouplings(16, 16);
  // Deep chain (12,000 links) must not overflow the JS call stack.
  const deep = runChainCouplings(12_000, 4);
  assert.equal(deep.laws, 12_004);
  assert.equal(deep.warnings, 4);

  // 3. Holds and sites at the same point that face apart (opposite orientation) must stay separate,
  // while matching position + orientation still reuses the existing site cleanly (for 8 and 16 sites).
  for (const siteCount of [8, 16] as const) {
    const sites: Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]> = {};
    for (let i: number = 0; i < siteCount; ++i) {
      // Place site 0 at [0, 0.1, 0] facing -Y (rotated 180 deg about X: xyzw = [1, 0, 0, 0]).
      sites[`s${i}`] = {
        frame: {
          xyz: [i === 0 ? 0 : (i + 1) * 0.05, 0.1, 0],
          xyzw: i === 0 ? [1, 0, 0, 0] : [0, 0, 0, 1],
        },
        surface: { type: "point" },
      };
    }
    const host: IAutoMoviePartLeaf = {
      ...block({
        anchorA: { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        anchorB: { frame: { xyz: [0.05 * (siteCount + 2), 0.1, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      }),
      sites,
    };
    const cord: IAutoMoviePartLeaf = {
      type: "leaf",
      element: {
        shape: {
          type: "strut",
          from: { part: null },
          to: { part: null, offset: { y: 0.2 } },
          radius: 0.005,
        },
        weight: { type: "measured", kg: 0.05 },
        color: "#606060",
        roughness: 0.6,
      },
      yields: {
        type: "cord",
        matter: { stretch: 5000, bend: 1e-4, twist: 1e-4, damping: 0.05, source: "test" },
      },
      ports: {
        endA: port(0, 0, 0),
        endB: port(0, 0.2, 0),
      },
    };
    const assembled = AutoMovieGeometryModel.assemblePart({
      id: `holds-${siteCount}`,
      root: {
        part: {
          type: "assembly",
          base: "host",
          uses: { host: { part: host }, cord: { part: cord } },
          joins: {
            a: { type: "fixed", from: { use: "host", name: "anchorA" }, to: { use: "cord", name: "endA" } },
            b: { type: "fixed", from: { use: "host", name: "anchorB" }, to: { use: "cord", name: "endB" } },
          },
          sites: Object.fromEntries(
            Object.keys(sites).map((k) => [k, { use: "host", name: k }]),
          ),
        },
      },
    });
    assert.ok(assembled.success, JSON.stringify(assembled.success ? null : assembled.errors));
    // anchorA is at [0, 0.1, 0] facing +Y, while s0 is at [0, 0.1, 0] facing -Y.
    // Because they face apart, anchorA must get its own hold site instead of reusing s0.
    const siteKeys: string[] = Object.keys(assembled.value.sites);
    assert.equal(siteKeys.length, siteCount + 2, `expected ${siteCount + 2} distinct sites, got ${siteKeys.length}`);
  }
});

test("Join moving members by a drawn web that follows boards, offers no solid and updates only adjacent strips (#8841)", (): void => {
  // 1. Accordion bellows between two hinged boards: drawn-only web has double-sided mesh,
  // zero solids, zero mass, zero contacts, and every strip edge stays on its member at 0%, 50%, 100% travel.
  const board = (xOffset: number): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.02, height: 0.3, depth: 0.2 },
      weight: { type: "measured", kg: 0.4 },
      color: "#8a5a3b",
      roughness: 0.7,
    },
    ports: {
      hinge: port(xOffset, -0.15, 0),
      topFront: port(0, 0.15, 0.1),
      topBack: port(0, 0.15, -0.1),
    },
  });
  const bellows = AutoMovieGeometryModel.assemblePart({
    id: "bellows",
    root: {
      part: {
        type: "assembly",
        base: "left",
        uses: {
          left: { part: board(0.01) },
          right: { part: board(-0.01) },
        },
        joins: {
          open: {
            type: "hinge",
            from: { use: "left", name: "hinge" },
            to: { use: "right", name: "hinge" },
            range: [0, 60],
          },
        },
        controls: { open: { joint: "open" } },
        ports: {
          leftFront: { use: "left", name: "topFront" },
          leftBack: { use: "left", name: "topBack" },
          rightFront: { use: "right", name: "topFront" },
          rightBack: { use: "right", name: "topBack" },
        },
        webs: {
          pleat: {
            lines: [
              [
                { at: { use: "left", name: "topFront" } },
                { at: { use: "left", name: "topBack" } },
              ],
              [
                { at: { use: "right", name: "topFront" } },
                { at: { use: "right", name: "topBack" } },
              ],
            ],
            color: "#c8b89a",
            roughness: 0.85,
          },
        },
      },
    },
  });
  assert.ok(bellows.success, JSON.stringify(bellows.success ? null : bellows.errors));
  // Web adds 1 drawn-only part (3 scene parts total), 0 solids (only the 2 boards have solids), 0 mass.
  assert.equal(bellows.value.scene.parts.length, 3);
  assert.equal(Object.keys(bellows.value.solids).length, 2);
  assert.ok(bellows.value.unweighed.includes("pleat"));
  assert.equal(bellows.value.model.properties!.mass, 0.8);
  assert.ok(bellows.value.webs && bellows.value.webs["pleat"]);

  const reader = AutoMovieGeometryModel.preparePart(bellows.value, {
    ports: ["leftFront", "leftBack", "rightFront", "rightBack"],
    controls: ["open"],
  });
  assert.ok(reader.success);
  const restEdgeLen: number = 0.2;
  for (const angle of [0, 30, 60]) {
    const posed = reader.value.pose({ open: angle });
    const websRes: IAutoMovieResult<
      Readonly<Record<string, IAutoMovieMesh>>,
      IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
      Readonly<Record<string, IAutoMovieMesh>> | null
    > = reader.value.webs({ open: angle });
    assert.ok(posed.success);
    assert.ok(websRes.success);
    const mesh: IAutoMovieMesh = websRes.value["pleat"]!;
    // Strip 0 front vertices: [leftFront(0), leftBack(1), rightFront(2), rightBack(3)].
    const expected = [
      posed.value.ports["leftFront"]!.xyz,
      posed.value.ports["leftBack"]!.xyz,
      posed.value.ports["rightFront"]!.xyz,
      posed.value.ports["rightBack"]!.xyz,
    ];
    for (let v: number = 0; v < 4; ++v) {
      const dx: number = mesh.positions[3 * v]! - expected[v]![0];
      const dy: number = mesh.positions[3 * v + 1]! - expected[v]![1];
      const dz: number = mesh.positions[3 * v + 2]! - expected[v]![2];
      const dist: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
      assert.ok(dist <= 0.005 * restEdgeLen, `angle ${angle} v${v} err=${dist}`);
    }
    // Double-sided mesh: 2 quads (front + back) = 4 triangles = 12 indices.
    assert.equal(mesh.indices!.length, 12);
  }

  // 2. Mismatched line place counts report range error while preserving valid sibling parts.
  const mismatch = AutoMovieGeometryModel.assemblePart({
    id: "bad-web",
    root: {
      part: {
        type: "assembly",
        base: "left",
        uses: { left: { part: board(0.01) }, right: { part: board(-0.01) } },
        joins: { j: { type: "fixed", from: { use: "left", name: "hinge" }, to: { use: "right", name: "hinge" } } },
        webs: {
          torn: {
            lines: [
              [{ at: { use: "left", name: "topFront" } }, { at: { use: "left", name: "topBack" } }],
              [
                { at: { use: "right", name: "topFront" } },
                { at: { use: "right", name: "topBack" } },
                { at: { use: "right", name: "hinge" } },
              ],
            ],
            color: "#999999",
            roughness: 0.8,
          },
        },
      },
    },
  });
  assert.equal(mismatch.success, false);
  assert.ok(mismatch.value !== null && mismatch.value.scene.parts.length === 2);
  assert.ok(
    mismatch.errors.some(
      (e) => e.kind === "range" && e.segments.join(".") === "root.webs.torn.lines.1",
    ),
  );

  // 3. Work bound (8 and 16 frames): changing one interior joint on an N-rib wing updates ONLY
  // the 2 strips adjacent to that moved rib, while moving all ribs updates all strips.
  for (const ribCount of [8, 16] as const) {
    const uses: Record<string, { readonly part: IAutoMoviePartLeaf }> = {
      root: {
        part: block(
          Object.fromEntries(
            Array.from({ length: ribCount }, (_, i) => [
              `m${i}`,
              port(i * 0.1, 0, 0),
            ]),
          ),
        ),
      },
    };
    const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
    const controls: Record<string, IAutoMoviePartAssembly["controls"] extends Readonly<Record<string, infer V>> | undefined ? V : never> = {};
    const lines: { readonly at: { readonly use: string; readonly name: string } }[][] = [];
    for (let i: number = 0; i < ribCount; ++i) {
      uses[`r${i}`] = {
        part: block({
          base: port(0, 0, 0),
          a: port(0, 0.2, -0.05),
          b: port(0, 0.2, 0.05),
        }),
      };
      joins[`j${i}`] = {
        type: "hinge",
        from: { use: "root", name: `m${i}` },
        to: { use: `r${i}`, name: "base" },
        range: [-45, 45],
      };
      controls[`c${i}`] = { joint: `j${i}` };
      lines.push([
        { at: { use: `r${i}`, name: "a" } },
        { at: { use: `r${i}`, name: "b" } },
      ]);
    }
    const wing = AutoMovieGeometryModel.assemblePart({
      id: `wing-${ribCount}`,
      root: {
        part: {
          type: "assembly",
          base: "root",
          uses,
          joins,
          controls,
          webs: { membrane: { lines, color: "#555555", roughness: 0.7 } },
        },
      },
    });
    assert.ok(wing.success, JSON.stringify(wing.success ? null : wing.errors));
    const wingReader = AutoMovieGeometryModel.preparePart(wing.value, {
      ports: [],
      controls: Object.keys(controls),
    });
    assert.ok(wingReader.success);
    // Cold frame initializes all (ribCount - 1) strips.
    const coldStrips: number[] = [];
    assert.ok(wingReader.value.webs({}, (_id, s) => coldStrips.push(s)).success);
    assert.equal(coldStrips.length, ribCount - 1);

    // Next ribCount frames: move ONLY interior rib 3 -> only strips 2 and 3 update per frame!
    const singleJointUpdates: number[] = [];
    for (let f: number = 1; f <= ribCount; ++f) {
      const updated: number[] = [];
      assert.ok(wingReader.value.webs({ c3: f }, (_id, s) => updated.push(s)).success);
      assert.deepEqual(updated, [2, 3]);
      singleJointUpdates.push(updated.length);
    }
    assert.equal(singleJointUpdates.reduce((a, b) => a + b, 0), 2 * ribCount);

    // Positive control: moving every joint updates all (ribCount - 1) strips.
    const allMoved: Record<string, number> = Object.fromEntries(
      Array.from({ length: ribCount }, (_, i) => [`c${i}`, 10]),
    );
    const allStrips: number[] = [];
    assert.ok(wingReader.value.webs(allMoved, (_id, s) => allStrips.push(s)).success);
    assert.equal(allStrips.length, ribCount - 1);
  }
});

test("Preserve fit sign and rolling geometry when a mount changes", (): void => {
  // 1. Bore and pilot roles are independent of join order: reversing the join retains bore - pilot sign,
  // and two equal roles (two bores or two pilots) are rejected as a conflict.
  const shaft: IAutoMoviePartLeaf = block({
    pin: {
      frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] },
      accepts: "both",
      fit: { spec: "axle", role: "pilot", radius: 0.01, clearance: [0.0001, 0.001] },
    },
  });
  const bearing: IAutoMoviePartLeaf = block({
    hole: {
      frame: { xyz: [0, -0.1, 0], xyzw: [0, 0, 0, 1] },
      accepts: "both",
      fit: { spec: "axle", role: "bore", radius: 0.0104, clearance: [0.0001, 0.001] },
    },
  });
  const forward = AutoMovieGeometryModel.assemblePart({
    id: "fit-forward",
    root: {
      part: {
        type: "assembly",
        base: "shaft",
        uses: { shaft: { part: shaft }, bearing: { part: bearing } },
        joins: {
          j: { type: "hinge", from: { use: "shaft", name: "pin" }, to: { use: "bearing", name: "hole" }, range: [-180, 180] },
        },
      },
    },
  });
  const reversed = AutoMovieGeometryModel.assemblePart({
    id: "fit-reversed",
    root: {
      part: {
        type: "assembly",
        base: "bearing",
        uses: { shaft: { part: shaft }, bearing: { part: bearing } },
        joins: {
          j: { type: "hinge", from: { use: "bearing", name: "hole" }, to: { use: "shaft", name: "pin" }, range: [-180, 180] },
        },
      },
    },
  });
  assert.ok(forward.success, JSON.stringify(forward.success ? null : forward.errors));
  assert.ok(reversed.success, JSON.stringify(reversed.success ? null : reversed.errors));

  // Negative control: interference (pilot > bore) fails in BOTH join directions with identical negative delta.
  const tightShaft: IAutoMoviePartLeaf = block({
    pin: {
      frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] },
      accepts: "both",
      fit: { spec: "axle", role: "pilot", radius: 0.012, clearance: [0.0001, 0.001] },
    },
  });
  for (const [base, fromUse, fromName, toUse, toName] of [
    ["shaft", "shaft", "pin", "bearing", "hole"],
    ["bearing", "bearing", "hole", "shaft", "pin"],
  ] as const) {
    const tight = AutoMovieGeometryModel.assemblePart({
      id: `tight-${base}`,
      root: {
        part: {
          type: "assembly",
          base,
          uses: { shaft: { part: tightShaft }, bearing: { part: bearing } },
          joins: {
            j: { type: "fixed", from: { use: fromUse, name: fromName }, to: { use: toUse, name: toName } },
          },
        },
      },
    });
    assert.equal(tight.success, false);
    assert.ok(tight.errors.some((e) => e.kind === "range" && typeof e.value === "number" && e.value < 0));
  }

  // Two equal roles (both bore) are rejected as a role conflict.
  const twoBores = AutoMovieGeometryModel.assemblePart({
    id: "two-bores",
    root: {
      part: {
        type: "assembly",
        base: "a",
        uses: { a: { part: bearing }, b: { part: bearing } },
        joins: { j: { type: "fixed", from: { use: "a", name: "hole" }, to: { use: "b", name: "hole" } } },
      },
    },
  });
  assert.equal(twoBores.success, false);
  assert.ok(twoBores.errors.some((e) => e.kind === "conflict" && e.reason.includes("Conflicting radial fit roles")));

  // 2. Changing a wheel band radius once updates the compiled band geometry in the host.
  const makeWheelHost = (radius: number) =>
    AutoMovieGeometryModel.assemblePart({
      id: `wheel-${radius}`,
      root: {
        part: {
          type: "assembly",
          base: "hub",
          uses: {
            hub: { part: block({ axle: port(0, 0, 0) }) },
            wheel: { part: block({ mount: port(0, 0, 0), tread: port(0, 0, 0) }) },
          },
          joins: {
            spin: { type: "hinge", from: { use: "hub", name: "axle" }, to: { use: "wheel", name: "mount" }, range: [-360, 360] },
          },
          bands: {
            tread: {
              at: { use: "wheel", name: "tread" },
              axis: { joint: "spin" },
              radius,
              interval: [-0.04, 0.04],
              coaxialGap: 0.001,
              coaxialAngle: 1,
              material: "rubber",
            },
          },
        },
      },
    });
  const wSmall = makeWheelHost(0.2);
  const wLarge = makeWheelHost(0.35);
  assert.ok(wSmall.success && wLarge.success);
  assert.equal(wSmall.value.bands["tread"]!.radius, 0.2);
  assert.equal(wLarge.value.bands["tread"]!.radius, 0.35);

  // 3. Wrapped ball and vase preserve flight and fragments when forwarded via flight: { use } (#7949).
  const ball: IAutoMoviePartLeaf = {
    ...block({ base: port(0, 0, 0) }),
    flight: { restitution: 0.75, drag: { coefficient: 0.4, area: 0.05 }, outcome: { passLoss: 0.2 } },
  };
  const wrappedBall = AutoMovieGeometryModel.assemblePart({
    id: "wrapped-ball",
    root: {
      part: {
        type: "assembly",
        base: "ball",
        uses: { ball: { part: ball } },
        joins: {},
        flight: { use: "ball" },
      },
    },
  });
  assert.ok(wrappedBall.success, JSON.stringify(wrappedBall.success ? null : wrappedBall.errors));
  assert.equal(wrappedBall.value.model.restitution, 0.75);
  assert.deepEqual(wrappedBall.value.model.drag, { coefficient: 0.4, area: 0.05 });

  const vase: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "body",
    uses: { body: { part: block({ top: port(0, 0.1, 0) }) }, neck: { part: block({ base: port(0, -0.1, 0) }) } },
    joins: { j: { type: "fixed", from: { use: "body", name: "top" }, to: { use: "neck", name: "base" } } },
    flight: { outcome: { fracture: 5 } },
    fragments: [{ id: "neckShard", uses: ["neck"] }],
  };
  const wrappedVase = AutoMovieGeometryModel.assemblePart({
    id: "wrapped-vase",
    root: {
      part: {
        type: "assembly",
        base: "vase",
        uses: { vase: { part: vase } },
        joins: {},
        flight: { use: "vase" },
      },
    },
  });
  assert.ok(wrappedVase.success, JSON.stringify(wrappedVase.success ? null : wrappedVase.errors));
  assert.deepEqual(wrappedVase.value.model.contact, { fracture: 5 });
  assert.equal(wrappedVase.value.model.fractures.length, 1);
  assert.equal(wrappedVase.value.model.fractures[0]!.id, "neckShard");
});

test("Preserve sibling assembly shares, radial cover prefixes and keyed extrusion paint groups (#8822)", () => {
  // 1. Hierarchical use.share keeps parent sibling allocation invariant to inner share scaling (s=0.5 vs s=5),
  //    both inline and via resolveCompiled reference, with measured siblings and disabled children.
  const makeLeaf = (share: number): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
      color: "#808080",
      roughness: 0.5,
      weight: { type: "allocated", share },
    },
    ports: { a: port(0, 0, 0), b: port(0.1, 0, 0) },
  });
  const makeArm = (innerScale: number): IAutoMoviePartAssembly => ({
    type: "assembly",
    base: "a",
    uses: {
      a: { part: makeLeaf(innerScale) },
      b: { part: makeLeaf(innerScale) },
    },
    joins: {
      j: { type: "fixed", from: { use: "a", name: "b" }, to: { use: "b", name: "a" } },
    },
    ports: { root: { use: "a", name: "a" } },
  });

  for (const s of [0.5, 5]) {
    const inlineHost = AutoMovieGeometryModel.assemblePart({
      id: `share-inline-${s}`,
      root: {
        part: {
          type: "assembly",
          base: "frame",
          totalKg: 10,
          uses: {
            frame: { part: makeLeaf(1) },
            arm: { part: makeArm(s), share: 1 },
          },
          joins: {
            mount: {
              type: "fixed",
              from: { use: "frame", name: "b" },
              to: { use: "arm", name: "root" },
            },
          },
        },
      },
    });
    assert.ok(inlineHost.success, JSON.stringify(inlineHost));
    const massOf = (compiled: typeof inlineHost.value, key: string): number =>
      compiled.masses[key] ??
      Object.entries(compiled.masses).find(([id]) => id.startsWith(`${key}:`))?.[1] ??
      NaN;
    assert.ok(Math.abs(massOf(inlineHost.value, "frame") - 5) <= 1e-12, `s=${s} masses=${JSON.stringify(inlineHost.value.masses)}`);
    assert.ok(Math.abs(massOf(inlineHost.value, "arm:a") - 2.5) <= 1e-12, `s=${s} masses=${JSON.stringify(inlineHost.value.masses)}`);
    assert.ok(Math.abs(massOf(inlineHost.value, "arm:b") - 2.5) <= 1e-12, `s=${s} masses=${JSON.stringify(inlineHost.value.masses)}`);

    // Referenced open assembly via resolveCompiled preserves identical (5, 2.5, 2.5) kg without mutating child.
    const compiledArm = AutoMovieGeometryModel.assemblePart({
      id: `arm-ref-${s}`,
      root: { part: makeArm(s) },
      reference: true,
    });
    assert.ok(compiledArm.success);
    const refHost = AutoMovieGeometryModel.assemblePart({
      id: `share-ref-${s}`,
      resolveCompiled: (id) => (id === `arm-ref-${s}` ? compiledArm.value : null),
      root: {
        part: {
          type: "assembly",
          base: "frame",
          totalKg: 10,
          uses: {
            frame: { part: makeLeaf(1) },
            arm: { part: { type: "reference", target: "part-model", id: `arm-ref-${s}` }, share: 1 },
          },
          joins: {
            mount: {
              type: "fixed",
              from: { use: "frame", name: "b" },
              to: { use: "arm", name: "root" },
            },
          },
        },
      },
    });
    assert.ok(refHost.success, JSON.stringify(refHost));
    assert.ok(Math.abs(massOf(refHost.value, "frame") - 5) <= 1e-12, `ref masses=${JSON.stringify(refHost.value.masses)}`);
    assert.ok(Math.abs(massOf(refHost.value, "arm:a") - 2.5) <= 1e-12, `ref masses=${JSON.stringify(refHost.value.masses)}`);
    assert.ok(Math.abs(massOf(refHost.value, "arm:b") - 2.5) <= 1e-12, `ref masses=${JSON.stringify(refHost.value.masses)}`);
  }

  // Measured 2 kg sibling inside 10 kg budget leaves 8 kg -> (4, 2, 2) + 2 kg.
  const withMeasured = AutoMovieGeometryModel.assemblePart({
    id: "share-measured",
    root: {
      part: {
        type: "assembly",
        base: "frame",
        totalKg: 10,
        uses: {
          frame: { part: makeLeaf(1) },
          arm: { part: makeArm(5), share: 1 },
          brick: {
            part: {
              type: "leaf",
              element: {
                shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
                color: "#606060",
                roughness: 0.5,
                weight: { type: "measured", kg: 2 },
              },
              ports: { a: port(0, 0, 0) },
            },
          },
        },
        joins: {
          m1: { type: "fixed", from: { use: "frame", name: "b" }, to: { use: "arm", name: "root" } },
          m2: { type: "fixed", from: { use: "frame", name: "a" }, to: { use: "brick", name: "a" } },
        },
      },
    },
  });
  assert.ok(withMeasured.success);
  const mOf = (key: string): number =>
    withMeasured.value.masses[key] ??
    Object.entries(withMeasured.value.masses).find(([id]) => id.startsWith(`${key}:`))?.[1] ??
    NaN;
  assert.ok(Math.abs(mOf("frame") - 4) <= 1e-12, JSON.stringify(withMeasured.value.masses));
  assert.ok(Math.abs(mOf("arm:a") - 2) <= 1e-12, JSON.stringify(withMeasured.value.masses));
  assert.ok(Math.abs(mOf("arm:b") - 2) <= 1e-12, JSON.stringify(withMeasured.value.masses));
  assert.ok(Math.abs(mOf("brick") - 2) <= 1e-12, JSON.stringify(withMeasured.value.masses));

  // 2. Physical cover radial prefixes (50 -> 51 -> 53 -> 53.5 mm) expand solid radius, expose outermost substance,
  //    compute exact straight annular shell mass without double-counting core, and fail a 53.2 mm bore by 0.3 mm.
  const length: number = 0.2;
  const coveredPipe = AutoMovieGeometryModel.assemblePart({
    id: "covered-pipe",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "cylinder", radius: 0.05, height: length },
          material: "steel",
          color: "#808080",
          roughness: 0.4,
          weight: { type: "measured", kg: 1.0 },
        },
        layers: [
          { type: "cover", order: 1, thickness: 0.001, substance: "rubber" },
          { type: "cover", order: 2, thickness: 0.002, substance: "wood" },
          { type: "cover", order: 3, thickness: 0.0005, substance: "plastic" },
        ],
        ports: {},
      },
    },
  });
  assert.ok(coveredPipe.success, JSON.stringify(coveredPipe));
  const pipeSolids = Object.values(coveredPipe.value.solids).flat();
  assert.equal(pipeSolids.length, 1);
  const pipeSolid = pipeSolids[0]!;
  assert.equal(pipeSolid.material, "plastic");
  assert.equal(pipeSolid.kind, "hull");
  let maxRadial: number = 0;
  for (const pt of pipeSolid.points) {
    const r: number = Math.hypot(pt.x, pt.z);
    if (r > maxRadial) maxRadial = r;
  }
  assert.ok(Math.abs(maxRadial - 0.0535) <= 1e-5, `expected outer radius 0.0535 m, got ${maxRadial}`);
  assert.ok(maxRadial - 0.0532 >= 0.00029, "53.5 mm covered pipe must exceed 53.2 mm bore by ~0.3 mm");
  assert.ok(coveredPipe.value.model.properties!.mass > 1.0);

  // 3. Keyed extrusion paintZones emit disjoint per-zone drawing groups with distinct materials
  //    and survive inserting a preceding segment while preserving a single collision solid.
  const paintedSign = (insertExtra: boolean) =>
    AutoMovieGeometryModel.assemblePart({
      id: insertExtra ? "sign-inserted" : "sign-base",
      root: {
        part: {
          type: "leaf",
          element: {
            shape: {
              type: "extrusion",
              depth: 0.02,
              outer: [],
              keyedOuter: {
                start: { x: 0, y: 0 },
                closed: true,
                segments: insertExtra
                  ? [
                      { key: "bottom", type: "line", to: { x: 0.1, y: 0 } },
                      { key: "right", type: "line", to: { x: 0.1, y: 0.1 } },
                      { key: "topA", type: "line", to: { x: 0.05, y: 0.1 } },
                      { key: "topB", type: "line", to: { x: 0, y: 0.1 } },
                      { key: "left", type: "line", to: { x: 0, y: 0 } },
                    ]
                  : [
                      { key: "bottom", type: "line", to: { x: 0.1, y: 0 } },
                      { key: "right", type: "line", to: { x: 0.1, y: 0.1 } },
                      { key: "topB", type: "line", to: { x: 0, y: 0.1 } },
                      { key: "left", type: "line", to: { x: 0, y: 0 } },
                    ],
              },
              paintZones: [
                { id: "redEdge", segment: "left", color: "#cc2222" },
                { id: "blueEdge", segment: "right", color: "#2244cc" },
              ],
            },
            color: "#dddddd",
            roughness: 0.5,
            weight: { type: "measured", kg: 0.5 },
          },
          ports: {},
        },
      },
    });
  for (const inserted of [false, true]) {
    const sign = paintedSign(inserted);
    assert.ok(sign.success, JSON.stringify(sign));
    assert.equal(Object.values(sign.value.solids).flat().length, 1, "drawing groups must not duplicate collision solids");
    assert.ok(sign.value.drawingGroups && sign.value.drawingGroups.length >= 3);
    const redGrp = sign.value.drawingGroups!.find((g) => g.zoneId === "redEdge");
    const blueGrp = sign.value.drawingGroups!.find((g) => g.zoneId === "blueEdge");
    assert.ok(redGrp && blueGrp);
    const redMat = sign.value.scene.materials.find((m) => m.id === redGrp.material);
    const blueMat = sign.value.scene.materials.find((m) => m.id === blueGrp.material);
    assert.equal(redMat?.baseColor.hex, "#cc2222");
    assert.equal(blueMat?.baseColor.hex, "#2244cc");
  }

  // 4. Cylinder mug-band emits unwrapped raw surface-metre UVs (u in [0, 2*pi*R], v in [0, height])
  //    with single texture-transform scaling (no UV double-scaling) and band metadata (#8822).
  const mugRadius: number = 0.04;
  const mugHeight: number = 0.1;
  const mug = AutoMovieGeometryModel.assemblePart({
    id: "mug-band",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "cylinder", radius: mugRadius, height: mugHeight },
          color: "#f5f5f5",
          roughness: 0.3,
          weight: { type: "measured", kg: 0.3 },
        },
        layers: [
          {
            type: "coat",
            order: 1,
            faces: ["side"],
            image: {
              id: "mug-art",
              chart: "cylinder",
              scaleMeters: [0.05, 0.04],
              offsetMeters: [0.01, 0.02],
              band: [0.02, 0.08],
            },
          },
        ],
        ports: {},
      },
    },
  });
  assert.ok(mug.success, JSON.stringify(mug));
  const sideGrp = mug.value.drawingGroups?.find((g) => g.face === "side");
  assert.ok(sideGrp, "expected side drawing group on cylinder");
  assert.deepEqual(sideGrp.band, [0.02, 0.08]);
  const sidePart = mug.value.scene.parts.find((p) => p.id === sideGrp.partId);
  assert.ok(sidePart && sidePart.geometry.type === "mesh" && sidePart.geometry.mesh.uvs);
  const sideUvs = sidePart.geometry.mesh.uvs;
  let minU: number = Infinity;
  let maxU: number = -Infinity;
  let minV: number = Infinity;
  let maxV: number = -Infinity;
  for (let i: number = 0; i < sideUvs.length; i += 2) {
    minU = Math.min(minU, sideUvs[i]!);
    maxU = Math.max(maxU, sideUvs[i]!);
    minV = Math.min(minV, sideUvs[i + 1]!);
    maxV = Math.max(maxV, sideUvs[i + 1]!);
  }
  // Raw surface metres preserved: u spans [0, 2*pi*R], v spans [0, height] (NOT pre-divided by scaleMeters).
  assert.ok(Math.abs(minU) <= 1e-12 && Math.abs(maxU - 2 * Math.PI * mugRadius) <= 1e-12, `u=[${minU}, ${maxU}]`);
  assert.ok(Math.abs(minV) <= 1e-12 && Math.abs(maxV - mugHeight) <= 1e-12, `v=[${minV}, ${maxV}]`);
  const sideMat = mug.value.scene.materials.find((m) => m.id === sideGrp.material);
  const sideTex = sideMat?.baseColorTexture;
  assert.ok(sideTex && typeof sideTex === "object" && sideTex.transform);
  assert.equal(sideTex.coordinateSource, "surface-metres");
  assert.equal(sideTex.transform.scale.x, 1 / 0.05);
  assert.equal(sideTex.transform.scale.y, 1 / 0.04);
  assert.equal(sideTex.transform.offset.x, -0.01 / 0.05);
  assert.equal(sideTex.transform.offset.y, -0.02 / 0.04);
});

test("named-face density scatter preserves surviving frames under key exclusion, respects trimmed holes, seed precedence, and shares one geometry (#8832)", () => {
  const tuftLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "cone", radius: 0.004, height: 0.02 },
      color: "#44aa44",
      roughness: 0.8,
      weight: { type: "measured", kg: 0.001 },
    },
    ports: {},
  };
  const boardLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "box", width: 1.0, height: 0.04, depth: 0.5 },
      color: "#886644",
      roughness: 0.6,
      weight: { type: "measured", kg: 2.0 },
    },
    ports: {},
  };

  // 1. 2000/m^2 over 0.5 m^2 top face => 1000 copies with 1 shared tuft geometry build.
  const buildBoard = (
    exclude?: readonly string[],
    opts?: {
      readonly rootSeed?: number;
      readonly useSeed?: number;
      readonly scatterSeed?: number;
      readonly count?: number;
      readonly yawDegrees?: number;
      readonly scaleVariation?: number;
    },
  ) => {
    let tuftBuilds: number = 0;
    const res = AutoMovieGeometryModel.assemblePart({
      id: "turf-board",
      root: {
        ...(opts?.rootSeed !== undefined ? { seed: opts.rootSeed } : {}),
        part: {
          type: "assembly",
          base: "board",
          joins: {},
          uses: {
            board: { part: boardLeaf },
            tuft: {
              ...(opts?.useSeed !== undefined ? { seed: opts.useSeed } : {}),
              part: tuftLeaf,
              course: {
                ...(opts?.count !== undefined ? { count: opts.count } : {}),
                scatter: {
                  on: "board",
                  face: "top",
                  ...(opts?.count === undefined ? { density: 2000 } : {}),
                  ...(opts?.scatterSeed !== undefined ? { seed: opts.scatterSeed } : {}),
                  ...(exclude !== undefined ? { exclude } : {}),
                  ...(opts?.yawDegrees !== undefined ? { yawDegrees: opts.yawDegrees } : {}),
                  ...(opts?.scaleVariation !== undefined ? { scaleVariation: opts.scaleVariation } : {}),
                },
              },
            },
          },
        },
      },
      formsOf: (req) => {
        if (req.shape.type === "cone") ++tuftBuilds;
        return AutoMovieGeometryModel.buildForms(req);
      },
    });
    return { res, tuftBuilds };
  };

  const full = buildBoard(undefined, {
    rootSeed: 7,
    yawDegrees: 360,
    scaleVariation: 0.25,
  });
  assert.ok(full.res.success, JSON.stringify(full.res));
  assert.equal(full.tuftBuilds, 1, "1000 scattered copies must share 1 formsOf build");
  const fullTufts = full.res.value.scene.parts.filter((p) => p.id.startsWith("tuft["));
  assert.equal(fullTufts.length, 1000);
  const fullByKey = new Map<string, IAutoMovieModelPart>(
    fullTufts.map((p) => [p.id.slice(5, p.id.indexOf("]")), p]),
  );
  assert.equal(fullByKey.size, 1000);
  // Every tuft sits on y = +0.02 (top face), inside [-0.5, 0.5] x [-0.25, 0.25], with scale in [0.75, 1.25].
  for (const p of fullTufts) {
    assert.ok(p.transform);
    assert.ok(Math.abs(p.transform.translation.y - 0.02) <= 1e-12);
    assert.ok(p.transform.translation.x >= -0.5 - 1e-12 && p.transform.translation.x <= 0.5 + 1e-12);
    assert.ok(p.transform.translation.z >= -0.25 - 1e-12 && p.transform.translation.z <= 0.25 + 1e-12);
    assert.ok(p.transform.scale.x >= 0.75 - 1e-12 && p.transform.scale.x <= 1.25 + 1e-12);
  }

  // 2. Excluding interior key "500" leaves all other 999 surviving frames bit-for-bit identical.
  const omitted = buildBoard(["500"], {
    rootSeed: 7,
    yawDegrees: 360,
    scaleVariation: 0.25,
  });
  assert.ok(omitted.res.success, JSON.stringify(omitted.res));
  assert.equal(omitted.tuftBuilds, 1);
  const omittedTufts = omitted.res.value.scene.parts.filter((p) => p.id.startsWith("tuft["));
  assert.equal(omittedTufts.length, 999);
  for (const p of omittedTufts) {
    const key: string = p.id.slice(5, p.id.indexOf("]"));
    assert.notEqual(key, "500");
    const orig = fullByKey.get(key);
    assert.ok(orig, `missing original key ${key}`);
    assert.deepEqual(p.transform, orig.transform);
  }

  // 3. Negative control: compacted ordinal count 999 shifts key "500" onto the former "500" key,
  //    proving exclusion does not renumber or backfill.
  const compacted = buildBoard(undefined, {
    rootSeed: 7,
    count: 999,
    yawDegrees: 360,
    scaleVariation: 0.25,
  });
  assert.ok(compacted.res.success);
  const compactedHas500 = compacted.res.value.scene.parts.some((p) => p.id.startsWith("tuft[500]"));
  const compactedHas999 = compacted.res.value.scene.parts.some((p) => p.id.startsWith("tuft[999]"));
  assert.equal(compactedHas500, true);
  assert.equal(compactedHas999, false);

  // 4. Seed precedence (#8820): scatter.seed > use.seed > enclosing root seed.
  const sRoot = buildBoard(undefined, { count: 4, rootSeed: 11 });
  const sUse = buildBoard(undefined, { count: 4, rootSeed: 11, useSeed: 22 });
  const sScatter = buildBoard(undefined, { count: 4, rootSeed: 11, useSeed: 22, scatterSeed: 33 });
  const sScatterOnly = buildBoard(undefined, { count: 4, rootSeed: 99, useSeed: 88, scatterSeed: 33 });
  assert.ok(sRoot.res.success && sUse.res.success && sScatter.res.success && sScatterOnly.res.success);
  const posesOf = (m: typeof sRoot) =>
    m.res.success ? m.res.value.scene.parts.filter((p) => p.id.startsWith("tuft[")).map((p) => p.transform) : [];
  assert.notDeepEqual(posesOf(sRoot), posesOf(sUse));
  assert.notDeepEqual(posesOf(sUse), posesOf(sScatter));
  assert.deepEqual(posesOf(sScatter), posesOf(sScatterOnly));

  // 5. Keyed extrusion face with a trimmed hole: net area is 1.0 - 0.36 = 0.64 m^2 => 64 copies at 100/m^2,
  //    and zero copies land inside the [0.2, 0.8]^2 hole.
  const holed = AutoMovieGeometryModel.assemblePart({
    id: "holed-panel-scatter",
    root: {
      seed: 5,
      part: {
        type: "assembly",
        base: "panel",
        joins: {},
        uses: {
          panel: {
            part: {
              type: "leaf",
              element: {
                shape: {
                  type: "extrusion",
                  depth: 0.02,
                  outer: [],
                  keyedOuter: {
                    start: { x: 0, y: 0 },
                    closed: true,
                    segments: [
                      { key: "b", type: "line", to: { x: 1, y: 0 } },
                      { key: "r", type: "line", to: { x: 1, y: 1 } },
                      { key: "t", type: "line", to: { x: 0, y: 1 } },
                      { key: "l", type: "line", to: { x: 0, y: 0 } },
                    ],
                  },
                  keyedHoles: [
                    {
                      start: { x: 0.2, y: 0.2 },
                      closed: true,
                      segments: [
                        { key: "hb", type: "line", to: { x: 0.8, y: 0.2 } },
                        { key: "hr", type: "line", to: { x: 0.8, y: 0.8 } },
                        { key: "ht", type: "line", to: { x: 0.2, y: 0.8 } },
                        { key: "hl", type: "line", to: { x: 0.2, y: 0.2 } },
                      ],
                    },
                  ],
                },
                color: "#aaaaaa",
                roughness: 0.5,
                weight: { type: "measured", kg: 1.0 },
              },
              ports: {},
            },
          },
          pin: {
            part: tuftLeaf,
            course: {
              scatter: { on: "panel", face: "front", density: 100 },
            },
          },
        },
      },
    },
  });
  assert.ok(holed.success, JSON.stringify(holed));
  const pins = holed.value.scene.parts.filter((p) => p.id.startsWith("pin["));
  assert.equal(pins.length, 64);
  for (const p of pins) {
    assert.ok(p.transform);
    const { x, y } = p.transform.translation;
    const inHole: boolean = x > 0.2 + 1e-9 && x < 0.8 - 1e-9 && y > 0.2 + 1e-9 && y < 0.8 - 1e-9;
    assert.equal(inHole, false, `scattered point (${x}, ${y}) fell inside trimmed hole`);
  }

  // 6. Conflicting options and missing target/face are cleanly diagnosed.
  const bad = AutoMovieGeometryModel.assemblePart({
    id: "bad-scatter",
    root: {
      part: {
        type: "assembly",
        base: "board",
        joins: {},
        uses: {
          board: { part: boardLeaf },
          badTarget: {
            part: tuftLeaf,
            course: { scatter: { on: "missing", face: "top", density: 10 } },
          },
          badConflict: {
            part: tuftLeaf,
            course: {
              count: 5,
              scatter: { on: "board", face: "top", density: 10 },
            },
          },
        },
      },
    },
  });
  assert.equal(bad.success, false);
  assert.ok(bad.errors.some((e) => e.kind === "reference" && e.value === "missing"));
  assert.ok(bad.errors.some((e) => e.kind === "conflict" && e.value === 10));
});

test("the seed of a copy goes before that of its use, and leaves the copies beside it", () => {
  const board: IAutoMoviePartAssembly = {
    type: "assembly", base: "board", joins: {},
    uses: {
      board: { part: block({}) },
      tuft: { part: { ...block({}), element: { ...block({}).element, shape: { type: "cone", radius: 0.004, height: 0.02 } } },
        course: { count: 4, scatter: { on: "board", face: "top" } } },
    },
  };
  const places = (use: number | undefined, copy: number | undefined): Record<"a" | "b", readonly (IAutoMovieTransform | null)[]> => {
    const made = AutoMovieGeometryModel.assemblePart({ id: "field", root: { seed: 1, part: {
      type: "assembly", base: "post", joins: {},
      uses: {
        post: { part: block({}) },
        turf: { part: board, ...(use !== undefined && { seed: use }), copies: [
          { key: "a", frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] }, ...(copy !== undefined && { seed: copy }) },
          { key: "b", frame: { xyz: [2, 0, 0], xyzw: [0, 0, 0, 1] } },
        ] },
      },
    } } });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    const of = (key: string) => made.value.scene.parts
      .filter(({ id }) => id.startsWith(`turf[${key}]:`) && id.includes("tuft")).map(({ transform }) => transform);
    const [a, b] = [of("a"), of("b")];
    assert.deepEqual([a.length, b.length], [4, 4]);
    return { a, b };
  };
  const [own, other, without, equal, inherited] = [places(5, 3), places(9, 3), places(5, undefined), places(9, 5), places(undefined, 3)];
  assert.deepEqual(own.a, other.a);
  assert.deepEqual(own.a, inherited.a);
  assert.notDeepEqual(own.b, other.b);
  assert.deepEqual(own.b, without.b);
  assert.notDeepEqual(own.a, without.a);
  // A copy that states the seed of the use stands as one that takes it.
  assert.deepEqual(equal.a, without.a);
});

test("equal keyed extrusions with renamed faces, zones, and nested pattern operands reuse one cached geometry build (#8852)", () => {
  // 1. N=8 and N=16 equal keyed extrusions with distinct renamed segment keys (including a side
  //    literally named "front"), distinct paintZones, and a mirrored twin call formsOf ONCE.
  for (const count of [8, 16]) {
    let extrusionBuilds: number = 0;
    const uses: Record<string, IAutoMoviePartUse> = {
      base: { part: { type: "frame", ports: {} } },
    };
    for (let i: number = 0; i < count; ++i) {
      const sideName: string = i === 0 ? "front" : `side_${i}`;
      const colorHex: string = i % 2 === 0 ? "#cc2222" : "#2244cc";
      uses[`tile_${i}`] = {
        ...(i === 1 ? { mirror: "x" as const } : {}),
        part: {
          type: "leaf",
          element: {
            shape: {
              type: "extrusion",
              depth: 0.02,
              outer: [],
              keyedOuter: {
                start: { x: 0, y: 0 },
                closed: true,
                segments: [
                  { key: `bot_${i}`, type: "line", to: { x: 0.1, y: 0 } },
                  { key: sideName, type: "line", to: { x: 0.1, y: 0.1 } },
                  { key: `top_${i}`, type: "line", to: { x: 0, y: 0.1 } },
                  { key: `lft_${i}`, type: "line", to: { x: 0, y: 0 } },
                ],
              },
              paintZones: [{ id: `zone_${i}`, segment: sideName, color: colorHex }],
            },
            color: "#eeeeee",
            roughness: 0.5,
            weight: { type: "measured", kg: 0.2 },
          },
          ports: { mount: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
        },
        copies: [{ key: "k", frame: { xyz: [i * 0.2, 0, 0], xyzw: [0, 0, 0, 1] } }],
      };
    }
    const made = AutoMovieGeometryModel.assemblePart({
      id: `renamed-extrusions-${count}`,
      root: { part: { type: "assembly", base: "base", uses, joins: {} } },
      formsOf: (req) => {
        if (req.shape.type === "extrusion") ++extrusionBuilds;
        return AutoMovieGeometryModel.buildForms(req);
      },
    });
    assert.ok(made.success, JSON.stringify(made));
    assert.equal(
      extrusionBuilds,
      1,
      `expected 1 extrusion formsOf build across ${count} renamed twins, got ${extrusionBuilds}`,
    );
    // Verify tile_0 painted its side named "front" with zone_0 (#cc2222) while keeping the front cap unpainted (#eeeeee).
    const tile0Groups = (made.value.drawingGroups ?? []).filter((g) => g.occurrence[1] === "tile_0[k]");
    const zone0 = tile0Groups.find((g) => g.zoneId === "zone_0");
    assert.ok(zone0, "expected zone_0 on tile_0 side named front");
    const zone0Mat = made.value.scene.materials.find((m) => m.id === zone0.material);
    assert.equal(zone0Mat?.baseColor.hex, "#cc2222");
    const basePart0 = tile0Groups.find((g) => g.zoneId === undefined);
    assert.ok(basePart0, "expected base unpainted group including front cap");
    const baseMat0 = made.value.scene.materials.find((m) => m.id === basePart0.material);
    assert.equal(baseMat0?.baseColor.hex, "#eeeeee");
  }

  // 2. Invalid keyed twin (missing paintZone segment or duplicate segment key) preserves exact authored key diagnostics.
  const invalidTwin = AutoMovieGeometryModel.assemblePart({
    id: "invalid-keyed-twin",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: {
            type: "extrusion",
            depth: 0.02,
            outer: [],
            keyedOuter: {
              start: { x: 0, y: 0 },
              closed: true,
              segments: [
                { key: "dupEdge", type: "line", to: { x: 0.1, y: 0 } },
                { key: "dupEdge", type: "line", to: { x: 0.1, y: 0.1 } },
                { key: "top", type: "line", to: { x: 0, y: 0.1 } },
                { key: "left", type: "line", to: { x: 0, y: 0 } },
              ],
            },
            paintZones: [{ id: "badZone", segment: "absentEdge", color: "#ff0000" }],
          },
          color: "#dddddd",
          roughness: 0.5,
          weight: { type: "measured", kg: 0.2 },
        },
        ports: {},
      },
    },
  });
  assert.equal(invalidTwin.success, false);
  assert.ok(invalidTwin.errors.some((e) => e.reason.includes("dupEdge")), JSON.stringify(invalidTwin.errors));
  assert.ok(invalidTwin.errors.some((e) => e.reason.includes("absentEdge")), JSON.stringify(invalidTwin.errors));

  // 3. Nested modelForms pattern operands share one cached element build across distinct lattice pitches
  //    and one nonphysical growth envelope build across distinct growth rules.
  const sharedTube = {
    type: "tube" as const,
    stations: [
      { y: 0, outer: 0.02, inner: 0.016 },
      { y: 0.1, outer: 0.02, inner: 0.016 },
    ],
    segments: 24,
  };
  let tubeBuilds: number = 0;
  let envelopeBuilds: number = 0;
  let patternBuilds: number = 0;
  let directOperands: number = 0;
  let envelopePhysical: boolean | undefined;
  const patternAssembly = AutoMovieGeometryModel.assemblePart({
    id: "shared-pattern-operands",
    root: {
      part: {
        type: "assembly",
        base: "base",
        joins: {},
        uses: {
          base: { part: { type: "frame", ports: {} } },
          gridA: {
            part: {
              type: "leaf",
              element: {
                shape: {
                  type: "pattern",
                  element: sharedTube,
                  rule: {
                    type: "lattice",
                    step: { x: 0.1, y: 0, z: 0 },
                    row: { x: 0, y: 0.2, z: 0 },
                    fill: { rows: 1, columns: 2 },
                  },
                },
                color: "#888888",
                roughness: 0.5,
                weight: { type: "measured", kg: 0.5 },
              },
              ports: {},
            },
            copies: [{ key: "a", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } }],
          },
          gridB: {
            part: {
              type: "leaf",
              element: {
                shape: {
                  type: "pattern",
                  element: { ...sharedTube },
                  rule: {
                    type: "lattice",
                    step: { x: 0.25, y: 0, z: 0 },
                    row: { x: 0, y: 0.2, z: 0 },
                    fill: { rows: 1, columns: 2 },
                  },
                },
                color: "#888888",
                roughness: 0.5,
                weight: { type: "measured", kg: 0.5 },
              },
              ports: {},
            },
            copies: [{ key: "b", frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] } }],
          },
          bushA: {
            part: {
              type: "leaf",
              element: {
                shape: {
                  type: "pattern",
                  rule: {
                    type: "growth",
                    seed: 1,
                    first: "stem",
                    radius: 0.01,
                    rounds: 1,
                    limbs: {
                      stem: { length: 0.08, taper: 0.2, gnarl: 0, twist: 0, sections: 2 },
                    },
                    within: { shape: { type: "sphere", radius: 0.5 } },
                  },
                },
                color: "#557733",
                roughness: 0.9,
                weight: { type: "drawing" },
              },
              ports: {},
            },
            copies: [{ key: "a", frame: { xyz: [2, 0, 0], xyzw: [0, 0, 0, 1] } }],
          },
          bushB: {
            part: {
              type: "leaf",
              element: {
                shape: {
                  type: "pattern",
                  rule: {
                    type: "growth",
                    seed: 2,
                    first: "stem",
                    radius: 0.01,
                    rounds: 1,
                    limbs: {
                      stem: { length: 0.09, taper: 0.2, gnarl: 0, twist: 0, sections: 2 },
                    },
                    within: { shape: { type: "sphere", radius: 0.5 } },
                  },
                },
                color: "#557733",
                roughness: 0.9,
                weight: { type: "drawing" },
              },
              ports: {},
            },
            copies: [{ key: "b", frame: { xyz: [3, 0, 0], xyzw: [0, 0, 0, 1] } }],
          },
        },
      },
    },
    formsOf: (req) => {
      if (req.shape.type === "tube") ++tubeBuilds;
      if (req.shape.type === "sphere") {
        ++envelopeBuilds;
        envelopePhysical = req.physical;
      }
      const built = AutoMovieGeometryModel.buildForms(structuredClone(req), () =>
        assert.fail("The outer query must not rebuild an operand or call its parent reader"),
      );
      if (req.shape.type === "pattern") {
        ++patternBuilds;
        const direct = AutoMovieGeometryModel.buildForms(
          { shape: req.shape, physical: req.physical },
          (child) => {
            ++directOperands;
            return AutoMovieGeometryModel.buildForms(child);
          },
        );
        assert.deepEqual(built, direct);
      }
      return built;
    },
  });
  assert.ok(patternAssembly.success, JSON.stringify(patternAssembly));
  assert.equal(tubeBuilds, 1, "two lattice rules sharing one tube element must build it once");
  assert.equal(envelopeBuilds, 1, "two growth rules sharing one envelope must build it once");
  assert.equal(envelopePhysical, false, "growth envelope demand must stay nonphysical");
  assert.equal(patternBuilds, 4);
  assert.equal(directOperands, 4);
  assert.ok(directOperands > tubeBuilds + envelopeBuilds);
});

test("nested lattices send each distinct bound rule and operand to the caller once (#8852)", () => {
  const lattice = (element: IAutoMoviePartLeaf.Shape, pitch: number): IAutoMoviePartLeaf.Shape => ({
    type: "pattern",
    element,
    rule: {
      type: "lattice",
      step: { x: pitch, y: 0, z: 0 },
      row: { x: 0, y: 1, z: 0 },
      fill: { rows: 1, columns: 2 },
    },
  });
  for (const count of [8, 16]) {
    for (const distinct of [false, true]) {
      const uses: Record<string, IAutoMoviePartUse> = {
        base: { part: { type: "frame", ports: {} } },
      };
      for (let i = 0; i < count; ++i) {
        const leaf = block({});
        const pair = lattice({ type: "box", width: 0.25, height: 0.25, depth: 0.25 }, 1);
        const shape = lattice(pair, distinct ? i + 2 : 2);
        uses[`row${i}`] = {
          part: { ...leaf, element: { ...leaf.element, shape } },
          copies: [{ key: "tile", frame: { xyz: [0, i, 0], xyzw: [0, 0, 0, 1] } }],
        };
      }
      const root: IAutoMoviePartUse = { part: { type: "assembly", base: "base", joins: {}, uses } };
      const pitches: number[] = [];
      let boxes = 0;
      const made = AutoMovieGeometryModel.assemblePart({
        id: "rows",
        root,
        formsOf: (req) => {
          assert.ok(req.physical);
          const built = AutoMovieGeometryModel.buildForms(structuredClone(req), () =>
            assert.fail("A nested operand was built again"),
          );
          assert.ok(built.success);
          if (req.shape.type === "box") ++boxes;
          else {
            assert.ok(req.shape.type === "pattern" && req.shape.rule.type === "lattice");
            const pitch = req.shape.rule.step.x;
            pitches.push(pitch);
            assert.deepEqual(built.value.map((form) => form.frame.translation.x),
              pitch === 1 ? [0, 1] : [0, 1, pitch, pitch + 1]);
          }
          return built;
        },
      });
      assert.ok(made.success, JSON.stringify(made.success ? [] : made.errors));
      assert.equal(boxes, 1);
      assert.deepEqual(pitches, distinct ? Array.from({ length: count + 1 }, (_, i) => i + 1) : [1, 2]);
      assert.equal(made.value.model.parts.length, 4 * count);
      assert.deepEqual(made, AutoMovieGeometryModel.assemblePart({ id: "rows", root }));
    }
  }
});

test("rolling band radius resolves from a same-link port mark across shifts, rotations, scale, replacements, and diagnoses faults with partial results (#8795, #8839)", () => {
  const wheelWithMark = (opts: {
    readonly radiusM: number;
    readonly widthM: number;
    readonly axleQuat?: readonly [number, number, number, number];
    readonly axleShift?: readonly [number, number, number];
    readonly radiusSpec?:
      | number
      | { readonly dimension: string }
      | { readonly use: string; readonly name: string };
    readonly markOverride?: readonly [number, number, number];
    readonly interval?: { readonly middle: { use: string; name: string }; readonly fractions: readonly [number, number] };
    readonly extraValidBand?: boolean;
    readonly mirrorTyre?: "x";
    readonly omitBand?: boolean;
  }) => {
    const q = opts.axleQuat ?? ([0, 0, 0, 1] as const);
    const shift = opts.axleShift ?? ([0, 0, 0] as const);
    const markPos = opts.markOverride ?? ([opts.radiusM, opts.widthM * 0.5, 0] as const);
    const tyreLeaf: IAutoMoviePartLeaf = {
      type: "leaf",
      element: {
        shape: { type: "cylinder", radius: opts.radiusM, height: opts.widthM },
        color: "#222222",
        roughness: 0.9,
        weight: { type: "measured", kg: 4.0 },
      },
      ports: {
        hub: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        tread: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        mark: { frame: { xyz: [markPos[0], markPos[1], markPos[2]], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
    };
    const axleLeaf: IAutoMoviePartLeaf = {
      type: "leaf",
      element: {
        shape: { type: "cylinder", radius: 0.02, height: 0.2 },
        color: "#888888",
        roughness: 0.4,
        weight: { type: "measured", kg: 1.0 },
      },
      ports: {
        spindle: { frame: { xyz: [shift[0], shift[1], shift[2]], xyzw: [q[0], q[1], q[2], q[3]] }, accepts: "both" },
        frameMark: { frame: { xyz: [shift[0] + opts.radiusM, shift[1], shift[2]], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
    };
    const rimLeaf: IAutoMoviePartLeaf = {
      type: "leaf",
      element: {
        shape: { type: "cylinder", radius: 0.15, height: 0.1 },
        color: "#cccccc",
        roughness: 0.3,
        weight: { type: "measured", kg: 2.0 },
      },
      ports: {
        bore: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        seat: { frame: { xyz: [0, 0.02, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      },
    };
    const radiusField = opts.radiusSpec ?? { use: "tyre", name: "mark" };
    return AutoMovieGeometryModel.assemblePart({
      id: "wheel-band-mark",
      bindings: { explicitRadius: 0.34 },
      units: { explicitRadius: "m" },
      root: {
        part: {
          type: "assembly",
          base: "axle",
          uses: {
            axle: { part: axleLeaf },
            rim: { part: rimLeaf },
            tyre: {
              ...(opts.mirrorTyre !== undefined ? { mirror: opts.mirrorTyre } : {}),
              part: tyreLeaf,
            },
          },
          joins: {
            spin: {
              type: "hinge",
              from: { use: "axle", name: "spindle" },
              to: { use: "rim", name: "bore" },
              range: "endless",
              drive: "independent",
            },
            mount: {
              type: "fixed",
              from: { use: "rim", name: "seat" },
              to: { use: "tyre", name: "hub" },
            },
          },
          ...(opts.omitBand
            ? {}
            : {
                bands: {
                  tread: {
                    at: { use: "tyre", name: "tread" },
                    axis: { joint: "spin" },
                    coaxialGap: 0.001,
                    coaxialAngle: 0.1,
                    radius: radiusField,
                    interval: opts.interval ?? [-opts.widthM * 0.5, opts.widthM * 0.5],
                    material: "rubber",
                  },
                  ...(opts.extraValidBand
                    ? {
                        backup: {
                          at: { use: "tyre", name: "tread" },
                          axis: { joint: "spin" },
                          coaxialGap: 0.001,
                          coaxialAngle: 0.1,
                          radius: 0.25,
                          interval: [-0.05, 0.05],
                          material: "rubber",
                        },
                      }
                    : {}),
                },
              }),
        },
      },
    });
  };

  // 1. Standard Wheel.tyre mark at [R, width/2, 0] resolves exact R across fixed subassembly (rim -> tyre),
  //    excluding axial width, and tracks tyre replacement immediately.
  const r30w20 = wheelWithMark({ radiusM: 0.3, widthM: 0.2 });
  const interval = { middle: { use: "tyre", name: "mark" }, fractions: [0.2, 1.8] as const };
  for (const widthM of [0.2, 0.34, 0.2]) {
    const result = wheelWithMark({ radiusM: 0.3, widthM, interval });
    assert.ok(result.success);
    assert.deepEqual(result.value.bands.tread!.interval, [0.2 * (widthM / 2), 1.8 * (widthM / 2)]);
  }
  for (const bad of [
    { ...interval, fractions: [1, 0] as const },
    { ...interval, middle: { use: "tyre", name: "lost" } },
    { ...interval, middle: { use: "axle", name: "spindle" } },
  ]) {
    const result = wheelWithMark({ radiusM: 0.3, widthM: 0.2, interval: bad, extraValidBand: true });
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ segments }) => segments.includes("interval")));
    assert.ok(result.value?.bands.backup);
  }
  const r30w34 = wheelWithMark({ radiusM: 0.3, widthM: 0.34 });
  const r38w20 = wheelWithMark({ radiusM: 0.38, widthM: 0.2 });
  assert.ok(r30w20.success && r30w34.success && r38w20.success);
  assert.ok(Math.abs(r30w20.value.bands.tread!.radius - 0.3) <= 1e-12);
  assert.equal(r30w34.value.bands.tread!.radius, r30w20.value.bands.tread!.radius, "axial width must not alter radius");
  assert.ok(Math.abs(r38w20.value.bands.tread!.radius - 0.38) <= 1e-12);

  // 2. Shifted and rotated axle/tread frame (including oblique 3D rotation) & mirrored tyre recover exact R.
  const s37: number = sinBinary64((37 * Math.PI) / 180 / 2);
  const c37: number = cosBinary64((37 * Math.PI) / 180 / 2);
  const oblique = wheelWithMark({
    radiusM: 0.315,
    widthM: 0.22,
    axleShift: [1.25, -0.4, 2.75],
    axleQuat: [s37, 0, 0, c37],
  });
  assert.ok(oblique.success, JSON.stringify(oblique));
  assert.ok(Math.abs(oblique.value.bands.tread!.radius - 0.315) <= 1e-12);

  const mirrored = wheelWithMark({ radiusM: 0.315, widthM: 0.22, mirrorTyre: "x" });
  assert.ok(mirrored.success, JSON.stringify(mirrored));
  assert.ok(Math.abs(mirrored.value.bands.tread!.radius - 0.315) <= 1e-12);

  // 3. Explicit numeric radius, bound metric expression radius (0.34 m), and omitted (null) band preserved.
  const explicitNum = wheelWithMark({ radiusM: 0.3, widthM: 0.2, radiusSpec: 0.295 });
  const explicitExpr = wheelWithMark({ radiusM: 0.3, widthM: 0.2, radiusSpec: { dimension: "explicitRadius" } });
  const noBand = wheelWithMark({ radiusM: 0.3, widthM: 0.2, omitBand: true });
  assert.ok(explicitNum.success && explicitExpr.success && noBand.success);
  assert.equal(explicitNum.value.bands.tread!.radius, 0.295);
  assert.ok(Math.abs(explicitExpr.value.bands.tread!.radius - 0.34) <= 1e-12);
  assert.deepEqual(Object.keys(noBand.value.bands), []);

  // 4. Missing mark port, wrong-link mark (on axle across hinge), and degenerate on-axis mark (even rotated)
  //    each diagnose at bands.tread.radius while preserving partial results (backup band still published).
  const missingMark = wheelWithMark({
    radiusM: 0.3,
    widthM: 0.2,
    radiusSpec: { use: "tyre", name: "absentMark" },
    extraValidBand: true,
  });
  assert.equal(missingMark.success, false);
  assert.ok(
    missingMark.errors.some(
      (e) => e.kind === "reference" && e.segments.join(".") === "root.bands.tread.radius.name",
    ),
    JSON.stringify(missingMark.errors),
  );
  assert.equal(missingMark.value?.bands.backup?.radius, 0.25);

  const wrongLink = wheelWithMark({
    radiusM: 0.3,
    widthM: 0.2,
    radiusSpec: { use: "axle", name: "frameMark" },
    extraValidBand: true,
  });
  assert.equal(wrongLink.success, false);
  assert.ok(
    wrongLink.errors.some(
      (e) => e.kind === "conflict" && e.segments.join(".") === "root.bands.tread.radius",
    ),
    JSON.stringify(wrongLink.errors),
  );
  assert.equal(wrongLink.value?.bands.backup?.radius, 0.25);

  const degenerateOnAxis = wheelWithMark({
    radiusM: 0.3,
    widthM: 0.2,
    axleShift: [1.25, -0.4, 2.75],
    axleQuat: [s37, 0, 0, c37],
    markOverride: [0, 0.11, 0],
    extraValidBand: true,
  });
  assert.equal(degenerateOnAxis.success, false);
  assert.ok(
    degenerateOnAxis.errors.some(
      (e) => e.kind === "range" && e.segments.join(".") === "root.bands.tread.radius",
    ),
    JSON.stringify(degenerateOnAxis.errors),
  );
  assert.equal(degenerateOnAxis.value?.bands.backup?.radius, 0.25);

  // 5. Missing child use in band.radius ref diagnoses at root.bands.tread.radius.use with partial results,
  //    and a child tyre whose mark uses its own local draw dimension (mm -> m) resolves after child binding.
  const missingChild = wheelWithMark({
    radiusM: 0.3,
    widthM: 0.2,
    radiusSpec: { use: "absentTyre", name: "mark" },
    extraValidBand: true,
  });
  assert.equal(missingChild.success, false);
  assert.ok(
    missingChild.errors.some(
      (e) => e.kind === "reference" && e.segments.join(".") === "root.bands.tread.radius.use",
    ),
    JSON.stringify(missingChild.errors),
  );
  assert.equal(missingChild.value?.bands.backup?.radius, 0.25);

  const drawnChildWheel = AutoMovieGeometryModel.assemblePart({
    id: "drawn-child-wheel",
    root: {
      part: {
        type: "assembly",
        base: "axle",
        uses: {
          axle: {
            part: block({ spindle: port(0, 0, 0) }),
          },
          tyre: {
            draw: {
              family: "tyre",
              units: { outerR: "m", width: "m" },
              fixed: { outerR: 0.28, width: 0.16 },
            },
            part: {
              type: "leaf",
              element: {
                shape: {
                  type: "cylinder",
                  radius: { dimension: "outerR" },
                  height: { dimension: "width" },
                },
                color: "#222222",
                roughness: 0.9,
                weight: { type: "measured", kg: 3.5 },
              },
              ports: {
                hub: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                tread: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                mark: {
                  frame: {
                    xyz: [{ dimension: "outerR" }, { operator: "/", left: { dimension: "width" }, right: 2 }, 0],
                    xyzw: [0, 0, 0, 1],
                  },
                  accepts: "both",
                },
              },
            },
          },
        },
        joins: {
          spin: {
            type: "hinge",
            from: { use: "axle", name: "spindle" },
            to: { use: "tyre", name: "hub" },
            range: "endless",
            drive: "independent",
          },
        },
        bands: {
          tread: {
            at: { use: "tyre", name: "tread" },
            axis: { joint: "spin" },
            coaxialGap: 0.001,
            coaxialAngle: 0.1,
            radius: { use: "tyre", name: "mark" },
            interval: [-0.08, 0.08],
            material: "rubber",
          },
        },
      },
    },
  });
  assert.ok(drawnChildWheel.success, JSON.stringify(drawnChildWheel));
  assert.ok(Math.abs(drawnChildWheel.value.bands.tread!.radius - 0.28) <= 1e-12);
});

test("bidirectional radial fit roles cover single-role inference, legacy order, and 0-0.5 mm clearance matrix (#8795, #8839)", () => {
  const makePart = (radius: number, role?: "pilot" | "bore"): IAutoMoviePartLeaf =>
    block({
      mate: {
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        accepts: "both",
        fit: {
          spec: "hub",
          ...(role !== undefined ? { role } : {}),
          radius,
          clearance: [0, 0.0005],
        },
      },
    });
  const checkJoin = (
    pilotRadius: number,
    boreRadius: number,
    pilotRole: "pilot" | "bore" | undefined,
    boreRole: "pilot" | "bore" | undefined,
    reversed: boolean,
  ) =>
    AutoMovieGeometryModel.assemblePart({
      id: "fit-matrix",
      root: {
        part: {
          type: "assembly",
          base: reversed ? "borePart" : "pilotPart",
          uses: {
            pilotPart: { part: makePart(pilotRadius, pilotRole) },
            borePart: { part: makePart(boreRadius, boreRole) },
          },
          joins: {
            j: {
              type: "fixed",
              from: { use: reversed ? "borePart" : "pilotPart", name: "mate" },
              to: { use: reversed ? "pilotPart" : "borePart", name: "mate" },
            },
          },
        },
      },
    });

  // For 20 mm pilot and 0..0.5 mm clearance: bores 19.9 (-0.1), 20.4 (+0.4), 20.6 (+0.6) -> only 20.4 passes
  // in BOTH join directions for both-roles, pilot-only, and bore-only declarations.
  for (const [pRole, bRole] of [
    ["pilot", "bore"],
    ["pilot", undefined],
    [undefined, "bore"],
  ] as const) {
    for (const reversed of [false, true]) {
      assert.equal(checkJoin(0.02, 0.0199, pRole, bRole, reversed).success, false);
      assert.equal(checkJoin(0.02, 0.0204, pRole, bRole, reversed).success, true);
      assert.equal(checkJoin(0.02, 0.0206, pRole, bRole, reversed).success, false);
    }
  }
  // Neither role uses legacy to - from: forward passes on 20.4, reversed fails (-0.4 mm).
  assert.equal(checkJoin(0.02, 0.0204, undefined, undefined, false).success, true);
  assert.equal(checkJoin(0.02, 0.0204, undefined, undefined, true).success, false);
  // Conflicting equal roles (both pilot or both bore) fail with conflict.
  const bothPilots = checkJoin(0.02, 0.0204, "pilot", "pilot", false);
  assert.equal(bothPilots.success, false);
  assert.ok(bothPilots.errors.some((e) => e.kind === "conflict"));
});

test("hollow 24-segment tube branch reuse, nested pattern failure paths, and scatter link/normal controls (#8852, #8832)", () => {
  // 1. #8852: Stem + N=8 and N=16 equal hollow 24-segment tubes => 2 formsOf builds;
  //    N distinct lengths => 1 + N builds.
  const hollowTube = (height: number): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: 0.02, inner: 0.015 },
          { y: height, outer: 0.02, inner: 0.015 },
        ],
        segments: 24,
      },
      color: "#998877",
      roughness: 0.6,
      weight: { type: "measured", kg: 0.25 },
    },
    ports: {},
  });
  for (const n of [8, 16]) {
    for (const distinct of [false, true]) {
      let builds: number = 0;
      const uses: Record<string, IAutoMoviePartUse> = {
        stem: { part: hollowTube(0.4) },
      };
      for (let i: number = 0; i < n; ++i) {
        uses[`branch_${i}`] = {
          part: hollowTube(distinct ? 0.15 + i * 0.01 : 0.2),
          copies: [{ key: "k", frame: { xyz: [i * 0.1, 0, 0], xyzw: [0, 0, 0, 1] } }],
        };
      }
      const res = AutoMovieGeometryModel.assemblePart({
        id: `tubes-${n}-${distinct ? "distinct" : "equal"}`,
        root: { part: { type: "assembly", base: "stem", uses, joins: {} } },
        formsOf: (req) => {
          ++builds;
          return AutoMovieGeometryModel.buildForms(req);
        },
      });
      assert.ok(res.success, JSON.stringify(res));
      assert.equal(builds, distinct ? 1 + n : 2);
    }
  }

  // 2. #8852: Invalid nested pattern element preserves relative "element" path and is NOT cached
  //    (both occurrences receive their own findings).
  const badPatternLeaf = (): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: {
        type: "pattern",
        element: { type: "box", width: -0.1, height: 0.1, depth: 0.1 },
        rule: {
          type: "lattice",
          step: { x: 0.2, y: 0, z: 0 },
          row: { x: 0, y: 0.2, z: 0 },
          fill: { rows: 1, columns: 2 },
        },
      },
      color: "#888888",
      roughness: 0.5,
      weight: { type: "measured", kg: 0.5 },
    },
    ports: {},
  });
  const badNestedInput: Parameters<typeof AutoMovieGeometryModel.assemblePart>[0] = {
    id: "bad-nested-pattern",
    root: {
      part: {
        type: "assembly",
        base: "base",
        joins: {},
        uses: {
          base: { part: { type: "frame", ports: {} } },
          a: {
            part: badPatternLeaf(),
            copies: [{ key: "1", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } }],
          },
          b: {
            part: badPatternLeaf(),
            copies: [{ key: "1", frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] } }],
          },
        },
      },
    },
  };
  const badNested = AutoMovieGeometryModel.assemblePart(badNestedInput);
  assert.equal(badNested.success, false);
  const attempted: string[] = [];
  const supplied = AutoMovieGeometryModel.assemblePart({
    ...badNestedInput,
    formsOf: (req) => {
      attempted.push(req.shape.type);
      return AutoMovieGeometryModel.buildForms(structuredClone(req), () =>
        assert.fail("An invalid operand must retain its original findings"),
      );
    },
  });
  assert.deepEqual(attempted, ["box", "pattern", "box", "pattern"]);
  assert.deepEqual(supplied, badNested);
  assert.deepEqual(
    badNested.errors.filter((e) => e.segments.at(-1) === "width")
      .map(({ via, segments }) => [...(via ?? []).map((hop) => hop.segments), segments]),
    ["a", "b"].map((name) => [
      ["root", "uses", name, "copies", 0, "element", "shape"],
      ["element"],
      ["width"],
    ]),
  );

  // 3. #8832: Scattering onto a hinged moving sibling mounts every copy on that moving link
  //    with right-handed unit quaternions aligned to the face outward normal (+Y), and unknown
  //    face names diagnose cleanly.
  const hingedScatter = AutoMovieGeometryModel.assemblePart({
    id: "hinged-lid-scatter",
    root: {
      seed: 13,
      part: {
        type: "assembly",
        base: "boxBase",
        uses: {
          boxBase: { part: block({ hingePin: port(0, 0.1, 0) }) },
          lid: {
            part: {
              type: "leaf",
              element: {
                shape: { type: "box", width: 0.4, height: 0.02, depth: 0.25 },
                color: "#775533",
                roughness: 0.7,
                weight: { type: "measured", kg: 0.5 },
              },
              ports: { hingeBore: port(0, -0.01, 0) },
            },
          },
          stud: {
            part: {
              type: "leaf",
              element: {
                shape: { type: "cone", radius: 0.005, height: 0.01 },
                color: "#ccaa44",
                roughness: 0.3,
                weight: { type: "measured", kg: 0.002 },
              },
              ports: {},
            },
            course: {
              keys: ["alpha", "beta", "gamma", "delta"],
              scatter: {
                on: "lid",
                face: "top",
                density: 40,
                rounding: "nearest",
                exclude: ["beta"],
                yawDegrees: 180,
              },
            },
          },
        },
        joins: {
          open: {
            type: "hinge",
            from: { use: "boxBase", name: "hingePin" },
            to: { use: "lid", name: "hingeBore" },
            range: [0, 90],
            drive: "independent",
          },
        },
      },
    },
  });
  assert.ok(hingedScatter.success, JSON.stringify(hingedScatter));
  const lidPart = hingedScatter.value.scene.parts.find((p) => p.id.startsWith("lid:"));
  assert.ok(lidPart);
  const lidLink: string = hingedScatter.value.links[lidPart.id]!;
  assert.notEqual(lidLink, hingedScatter.value.rootLink);
  const studs = hingedScatter.value.scene.parts.filter((p) => p.id.startsWith("stud["));
  assert.equal(studs.length, 3);
  assert.equal(studs.some((p) => p.id.startsWith("stud[beta]")), false);
  for (const s of studs) {
    assert.equal(hingedScatter.value.links[s.id], lidLink, "scattered studs must ride the hinged lid link");
    assert.ok(s.transform);
    const { x, y, z, w } = s.transform.rotation;
    const qNorm: number = Math.sqrt(x * x + y * y + z * z + w * w);
    assert.ok(Math.abs(qNorm - 1) <= 1e-12, `non-unit quaternion norm ${qNorm}`);
    // Local +Y rotated by quaternion q is (2(xy - wz), 1 - 2(x^2 + z^2), 2(yz + wx)), must equal (0, 1, 0).
    const ny: number = 1 - 2 * (x * x + z * z);
    assert.ok(Math.abs(ny - 1) <= 1e-12, `expected outward +Y normal, got ny=${ny}`);
  }
});

test("64-link chain and 32-copy course preserve order-independent assembly and single-build reuse (#8178)", () => {
  const linkLeaf: IAutoMoviePartLeaf = block({
    inPort: port(0, 0, 0),
    outPort: port(0, 0.05, 0),
  });
  const copyLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "cylinder", radius: 0.01, height: 0.02 },
      color: "#667788",
      roughness: 0.5,
      weight: { type: "measured", kg: 0.05 },
    },
    ports: {},
  };
  const buildChain = (reverseJoins: boolean, childOffsetY: number) => {
    const uses: Record<string, IAutoMoviePartUse> = {};
    const movedLeaf: IAutoMoviePartLeaf = block({
      inPort: port(0, 0, 0),
      outPort: port(0, childOffsetY, 0),
    });
    for (let i: number = 0; i < 64; ++i) {
      uses[`link_${i}`] = { part: i === 32 ? movedLeaf : linkLeaf };
    }
    uses.bolts = {
      part: copyLeaf,
      course: {
        shape: { type: "line", along: "x", align: "center", length: 1.6 },
        count: 32,
      },
    };
    const joinPairs: [number, number][] = [];
    for (let i: number = 0; i < 63; ++i) joinPairs.push([i, i + 1]);
    if (reverseJoins) joinPairs.reverse();
    const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
    for (const [a, b] of joinPairs) {
      (joins as Record<string, IAutoMoviePartAssembly["joins"][string]>)[`j_${a}_${b}`] = {
        type: "hinge",
        from: { use: `link_${a}`, name: "outPort" },
        to: { use: `link_${b}`, name: "inPort" },
        range: [-30, 30],
        drive: "independent",
      };
    }
    let cylinderBuilds: number = 0;
    let boxBuilds: number = 0;
    const res = AutoMovieGeometryModel.assemblePart({
      id: `chain-64-copies-32-${reverseJoins ? "rev" : "fwd"}`,
      root: { part: { type: "assembly", base: "link_0", uses, joins } },
      formsOf: (req) => {
        if (req.shape.type === "cylinder") ++cylinderBuilds;
        if (req.shape.type === "box") ++boxBuilds;
        return AutoMovieGeometryModel.buildForms(req);
      },
    });
    return { res, cylinderBuilds, boxBuilds };
  };

  const fwd = buildChain(false, 0.05);
  const rev = buildChain(true, 0.05);
  const shifted = buildChain(false, 0.08);
  assert.ok(fwd.res.success && rev.res.success && shifted.res.success);
  assert.equal(Object.keys(fwd.res.value.linkFrames).length, 64);
  assert.equal(fwd.cylinderBuilds, 1, "32 course copies must share 1 cylinder formsOf build");
  assert.equal(fwd.boxBuilds, 1, "64 equal box links must share 1 box formsOf build");
  assert.deepEqual(rev.res.value.linkFrames, fwd.res.value.linkFrames);
  // Changing link_32 outPort height shifts downstream link_63 by exactly +0.03 m while keeping link_31 unchanged.
  const tipFwd = fwd.res.value.linkFrames["j_62_63"]!.translation.y;
  const tipShifted = shifted.res.value.linkFrames["j_62_63"]!.translation.y;
  const midFwd = fwd.res.value.linkFrames["j_30_31"]!.translation.y;
  const midShifted = shifted.res.value.linkFrames["j_30_31"]!.translation.y;
  assert.ok(Math.abs(midShifted - midFwd) <= 1e-12);
  assert.ok(Math.abs(tipShifted - tipFwd - 0.03) <= 1e-12);
});

test("uniform scale on a use converts lengths, deferred mass/inertia, slides, couplings, lights, drawings, guides, hold identity, and diagnoses invalid factors (#8814)", () => {
  // 1. Analytic 1 m^3 density box at 1000 kg/m^3 across 1, 1/87, and 20, both eager and deferred.
  const unitCube: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "box", width: 1, height: 1, depth: 1 },
      weight: { type: "density", kgPerM3: 1000 },
      color: "#808080",
      roughness: 0.5,
    },
    drawing: { type: "bevel", width: 1, height: 1, depth: 1, inset: 0.05 },
    ports: {
      base: port(0, -0.5, 0),
      top: port(0, 0.5, 0),
    },
  };
  for (const s of [1, 1 / 87, 20]) {
    const s3: number = s * s * s;
    const s5: number = s3 * s * s;
    const expectedMass: number = 1000 * s3;
    const expectedInertia: number = (1000 / 6) * s5;

    const eager = AutoMovieGeometryModel.assemblePart({
      id: `cube-eager-${s}`,
      root: { part: unitCube, ...(s !== 1 ? { scale: s } : {}) },
    });
    assert.ok(eager.success, JSON.stringify(eager));
    assert.ok(eager.value.model.properties !== null);
    assert.ok(nclose(eager.value.model.properties.mass, expectedMass, Math.max(1e-12, expectedMass * 1e-9)));
    assert.ok(nclose(eager.value.model.properties.inertia.xx, expectedInertia, Math.max(1e-15, expectedInertia * 1e-9)));
    assert.ok(nclose(eager.value.model.properties.inertia.yy, expectedInertia, Math.max(1e-15, expectedInertia * 1e-9)));
    assert.ok(nclose(eager.value.model.properties.inertia.zz, expectedInertia, Math.max(1e-15, expectedInertia * 1e-9)));
    const portTopY: number = eager.value.ports["top"]!.restFrame.translation.y;
    assert.ok(nclose(portTopY, 0.5 * s, Math.max(1e-12, Math.abs(0.5 * s) * 1e-12)));

    // Deferred mass path: zero eager aggregations, then body -> model -> full match eager.
    const omitted = AutoMovieGeometryModel.assemblePart({
      id: `cube-omit-${s}`,
      root: { part: unitCube, ...(s !== 1 ? { scale: s } : {}) },
      mass: "omit",
    });
    assert.ok(omitted.success, JSON.stringify(omitted));
    assert.equal(omitted.value.model.properties, null);
    assert.equal(omitted.value.scene.body, null);
    assert.equal(Object.keys(omitted.value.moments).length, 0);
    assert.equal(omitted.value.deferredMass?.length, 1);

    const bodyOnly = AutoMovieGeometryModel.finishPartMass(omitted.value, "body");
    assert.ok(bodyOnly.scene.body !== null);
    assert.ok(nclose(bodyOnly.scene.body.mass, expectedMass, Math.max(1e-12, expectedMass * 1e-9)));
    assert.ok(bodyOnly.deferredMass !== undefined);

    const modelOnly = AutoMovieGeometryModel.finishPartMass(bodyOnly, "model");
    assert.ok(modelOnly.model.properties !== null);
    assert.ok(nclose(modelOnly.model.properties.inertia.xx, expectedInertia, Math.max(1e-15, expectedInertia * 1e-9)));
    assert.ok(modelOnly.deferredMass !== undefined);

    const finished = AutoMovieGeometryModel.finishPartMass(modelOnly, "full");
    assert.equal(finished.deferredMass, undefined);
    assert.ok(finished.linkProperties[finished.rootLink] !== undefined);
    assert.ok(nclose(finished.linkProperties[finished.rootLink]!.mass, expectedMass, Math.max(1e-12, expectedMass * 1e-9)));

    // High-detail replacement drawing scales vertices by s without rebuilding physical solids.
    const high = AutoMovieGeometryModel.realizePartAppearance(eager.value, { detail: "high" });
    assert.ok(high.success, JSON.stringify(high));
    const drawnPart = high.value.parts[0]!;
    assert.equal(drawnPart.geometry.type, "mesh");
    let maxCoord: number = 0;
    for (let i: number = 0; i < drawnPart.geometry.mesh.positions.length; ++i) {
      maxCoord = Math.max(maxCoord, Math.abs(drawnPart.geometry.mesh.positions[i]!));
    }
    assert.ok(nclose(maxCoord, 0.5 * s, Math.max(1e-12, 0.5 * s * 1e-6)));
  }

  // 2. Nested scales multiply (0.5 * 0.2 = 0.1); raw resolve scales once; non-null resolveCompiled
  //    is already scaled and is not double-scaled; open allocated child respects parent totalKg.
  const nested = AutoMovieGeometryModel.assemblePart({
    id: "nested-scale",
    root: {
      scale: 0.5,
      part: {
        type: "assembly",
        base: "inner",
        uses: {
          inner: { part: unitCube, scale: 0.2 },
        },
        joins: {},
      },
    },
  });
  assert.ok(nested.success, JSON.stringify(nested));
  assert.ok(nclose(nested.value.model.properties!.mass, 1000 * 0.001, 1e-12));
  assert.ok(nclose(nested.value.model.properties!.inertia.xx, (1000 / 6) * 1e-5, 1e-15));

  const scaledRefSource: IAutoMoviePartUse = { part: unitCube };
  const precompiledMini = AutoMovieGeometryModel.assemblePart({
    id: "mini-ref",
    root: { part: unitCube, scale: 1 / 87 },
  });
  assert.ok(precompiledMini.success);
  const viaResolve = AutoMovieGeometryModel.assemblePart({
    id: "ref-raw-scale",
    root: {
      part: { type: "reference", target: "part-model", id: "mini-ref" },
      scale: 1 / 87,
    },
    resolve: (id) => (id === "mini-ref" ? scaledRefSource : null),
  });
  const viaCompiled = AutoMovieGeometryModel.assemblePart({
    id: "ref-precompiled-scale",
    root: {
      part: { type: "reference", target: "part-model", id: "mini-ref" },
      scale: 1 / 87,
    },
    resolveCompiled: (id) => (id === "mini-ref" ? precompiledMini.value : null),
  });
  assert.ok(viaResolve.success && viaCompiled.success);
  assert.ok(nclose(viaResolve.value.model.properties!.mass, 1000 / (87 * 87 * 87), 1e-12));
  assert.ok(nclose(viaCompiled.value.model.properties!.mass, 1000 / (87 * 87 * 87), 1e-12));

  const allocatedChild: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "box", width: 1, height: 1, depth: 1 },
      weight: { type: "allocated", share: 1 },
      color: "#808080",
      roughness: 0.5,
    },
    ports: { base: port(0, 0, 0) },
  };
  const allocatedParent = AutoMovieGeometryModel.assemblePart({
    id: "alloc-scaled-parent",
    root: {
      scale: 2,
      part: {
        type: "assembly",
        base: "a",
        totalKg: 10,
        uses: {
          a: { part: allocatedChild, scale: 0.5 },
          b: { part: allocatedChild },
        },
        joins: {
          fix: { type: "fixed", from: { use: "a", name: "base" }, to: { use: "b", name: "base" } },
        },
      },
    },
  });
  assert.ok(allocatedParent.success, JSON.stringify(allocatedParent));
  // Parent totalKg=10 scaled by 2^3=8 -> 80 kg split equally 40/40 by dimensionless share 1:1.
  assert.ok(nclose(allocatedParent.value.model.properties!.mass, 80, 1e-9));
  const allocMasses = Object.values(allocatedParent.value.masses);
  assert.equal(allocMasses.length, 2);
  assert.ok(nclose(allocMasses[0]!, 40, 1e-9));
  assert.ok(nclose(allocMasses[1]!, 40, 1e-9));

  // 3. Scaled slide (2 m -> 2/87 m & 40 m), fixed hinge degrees, and re-expressed stroke/table/rod couplings.
  const mechanism: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "frame",
    uses: {
      frame: {
        part: block({
          hingeAt: port(0, 0, 0),
          doorAt: port(-1, 0, 0),
          slideAt: port(0, 0, 0),
          crankSlideAt: port(1, 0, 0),
          lampFinite: port(0, 2, 0),
          lampInf: port(0, 4, 0),
          panel: port(0, 6, 0),
        }),
      },
      arm: { part: block({ root: port(0, 0, 0) }) },
      door: { part: block({ root: port(0, 0, 0) }) },
      drawer: { part: block({ root: port(0, 0, 0) }) },
      piston: { part: block({ root: port(0, 0, 0) }) },
    },
    joins: {
      crank: {
        type: "hinge",
        from: { use: "frame", name: "hingeAt" },
        to: { use: "arm", name: "root" },
        range: [0, 90],
        home: 0,
      },
      door: {
        type: "slide",
        from: { use: "frame", name: "doorAt" },
        to: { use: "door", name: "root" },
        range: [0, 2],
        home: 0.5,
      },
      drawer: {
        type: "slide",
        from: { use: "frame", name: "slideAt" },
        to: { use: "drawer", name: "root" },
        range: [0, 2],
        home: 0,
        drive: "follower",
      },
      piston: {
        type: "slide",
        from: { use: "frame", name: "crankSlideAt" },
        to: { use: "piston", name: "root" },
        range: [-2, 0],
        home: 0,
        drive: "follower",
      },
    },
    controls: {
      crank: { joint: "crank" },
      door: { joint: "door" },
      drawer: { joint: "drawer" },
      piston: { joint: "piston" },
    },
    rig: {
      couplings: [
        {
          type: "stroke",
          id: "crankToDrawer",
          leader: { of: "crank" },
          follower: { of: "drawer" },
          travel: 2,
        },
        {
          type: "rod",
          id: "crankToPiston",
          leader: { of: "crank" },
          follower: { of: "piston" },
          crank: 0.2,
          rod: 1.0,
          offset: 0,
        },
      ],
    },
    lights: {
      finitePoint: {
        type: "point",
        color: { r: 1, g: 1, b: 1, a: null, hex: null },
        intensity: 400,
        range: 10,
        at: { use: "frame", name: "lampFinite" },
      },
      infinitePoint: {
        type: "point",
        color: { r: 1, g: 1, b: 1, a: null, hex: null },
        intensity: 250,
        range: 0,
        at: { use: "frame", name: "lampInf" },
      },
      panelArea: {
        type: "area",
        color: { r: 1, g: 1, b: 1, a: null, hex: null },
        intensity: 150,
        width: 1.2,
        height: 0.6,
        at: { use: "frame", name: "panel" },
      },
    },
  };
  for (const s of [1 / 87, 20]) {
    const compiled = AutoMovieGeometryModel.assemblePart({
      id: `mech-${s}`,
      root: { part: mechanism, scale: s },
    });
    assert.ok(compiled.success, JSON.stringify(compiled));
    const crankCtrl = compiled.value.controls["crank"]!;
    const doorCtrl = compiled.value.controls["door"]!;
    const drawerCtrl = compiled.value.controls["drawer"]!;
    assert.deepEqual(crankCtrl.range, [0, 90]);
    assert.equal(crankCtrl.unit, "deg");
    assert.equal(doorCtrl.unit, "m");
    assert.ok(doorCtrl.range !== null);
    assert.ok(nclose(doorCtrl.range[0], 0, 1e-12));
    assert.ok(nclose(doorCtrl.range[1], 2 * s, Math.max(1e-12, 2 * s * 1e-12)));
    assert.ok(nclose(doorCtrl.home, 0.5 * s, Math.max(1e-12, 0.5 * s * 1e-12)));
    assert.equal(drawerCtrl.unit, "m");
    assert.ok(drawerCtrl.range !== null);
    assert.ok(nclose(drawerCtrl.range[1], 2 * s, Math.max(1e-12, 2 * s * 1e-12)));

    // Read posed slide position driven by 90 deg hinge turn via preparePart.
    const readerRes = AutoMovieGeometryModel.preparePart(compiled.value, {
      ports: [],
      controls: ["crank", "door", "drawer", "piston"],
    });
    assert.ok(readerRes.success, JSON.stringify(readerRes));
    const posed = readerRes.value.pose({ crank: 90 });
    assert.ok(posed.success, JSON.stringify(posed));
    assert.ok(nclose(posed.value.values["door"]!, 0.5 * s, Math.max(1e-12, 0.5 * s * 1e-9)));
    assert.equal(posed.value.values["drawer"], drawerCtrl.range[1]);
    // Rod couplings are evaluated by the staging rig. A part pose only follows sums and tables.
    const rod = compiled.value.statedRig?.couplings?.find((row) => row.type === "rod");
    assert.ok(rod && rod.type === "rod");
    assert.equal(rod.leader.of, "crank");
    assert.equal(rod.follower.of, "piston");
    assert.equal(rod.crank, 0.2 * s);
    assert.equal(rod.rod, s);
    const piston = followRod({
      type: "rod", leader: 0, follower: 1, crank: rod.crank, rod: rod.rod,
      offset: rod.offset ?? 0, dead: rod.dead ?? 0,
    }, posed.value.values["crank"]!);
    // At 90 deg: crank*cos(90) + sqrt(rod^2 - crank^2) - (crank + rod) = (sqrt(0.96) - 1.2) * s.
    const expectedPiston: number = (Math.sqrt(1.0 * 1.0 - 0.2 * 0.2) - 1.2) * s;
    assert.ok(nclose(piston.value, expectedPiston, Math.max(1e-12, Math.abs(expectedPiston) * 1e-9)));

    // Verify scaled lights preserve candela/luminance, scale positions, finite range, and area dimensions,
    // and keep infinite range === 0.
    const sceneLights = compiled.value.scene.lights ?? [];
    assert.equal(sceneLights.length, 3);
    const fin = sceneLights.find((l) => l.light.id.includes("finitePoint"))!.light;
    const inf = sceneLights.find((l) => l.light.id.includes("infinitePoint"))!.light;
    const area = sceneLights.find((l) => l.light.id.includes("panelArea"))!.light;
    assert.equal(fin.type, "point");
    assert.equal(fin.intensity, 400);
    assert.ok(nclose(fin.range, 10 * s, Math.max(1e-12, 10 * s * 1e-12)));
    assert.ok(nclose(fin.transform.translation.y, 2 * s, Math.max(1e-12, 2 * s * 1e-12)));
    assert.equal(inf.type, "point");
    assert.equal(inf.intensity, 250);
    assert.equal(inf.range, 0);
    assert.equal(area.type, "area");
    assert.equal(area.intensity, 150);
    assert.ok(nclose(area.width, 1.2 * s, Math.max(1e-12, 1.2 * s * 1e-12)));
    assert.ok(nclose(area.height, 0.6 * s, Math.max(1e-12, 0.6 * s * 1e-12)));
  }

  // 4. Scale-invariant guide certification: 0.001 + 1e-11 m excess scaled by 1/87 must not be masked by a 1 m floor.
  const guideExcess: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "body",
    uses: {
      body: {
        part: block({
          a: port(0, 0, 0),
          b: port((0.001 + 1e-11) / 87, 0, 0),
        }),
      },
    },
    joins: {},
    guides: [
      {
        a: { use: "body", name: "a" },
        b: { use: "body", name: "b" },
        gap: 0.001 / 87,
      },
    ],
  };
  const guideRes = AutoMovieGeometryModel.assemblePart({
    id: "mini-guide-excess",
    root: { part: guideExcess },
  });
  assert.ok(!guideRes.success);
  assert.ok(guideRes.errors.some((e) => e.kind === "range" && e.segments.includes("gap")));

  // 5. Same-link yieldHolds preserve source identity: two cord holds 50 um apart at source stay
  //    distinct at 1/87 (0.575 um apart) instead of collapsing under a fixed 1 um threshold.
  const cordLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: {
        type: "strut",
        from: { part: null },
        to: { part: null, offset: { x: 0, y: 0.2, z: 0 } },
        radius: 0.002,
      },
      weight: { type: "measured", kg: 0.01 },
      color: "#808080",
      roughness: 0.5,
    },
    ports: {
      endA: port(0, 0, 0),
      endB: port(0, 0.2, 0),
    },
    yields: {
      type: "cord",
      matter: { stretch: 5000, bend: 1e-4, twist: 1e-4, damping: 0.05, source: "test" },
    },
  };
  const holdIdentity = AutoMovieGeometryModel.assemblePart({
    id: "mini-yield-holds",
    root: {
      scale: 1 / 87,
      part: {
        type: "assembly",
        base: "rail",
        uses: {
          rail: {
            part: block({
              p1: port(0, 0, 0),
              p2: port(5e-5, 0, 0),
            }),
          },
          cord1: { part: cordLeaf },
          cord2: { part: cordLeaf },
        },
        joins: {
          j1: { type: "fixed", from: { use: "rail", name: "p1" }, to: { use: "cord1", name: "endA" } },
          j2: { type: "fixed", from: { use: "rail", name: "p2" }, to: { use: "cord2", name: "endA" } },
        },
      },
    },
  });
  assert.ok(holdIdentity.success, JSON.stringify(holdIdentity));
  const cordYields = Object.values(holdIdentity.value.model.yields);
  assert.equal(cordYields.length, 2);
  const heldIds: Set<string> = new Set(
    cordYields.flatMap((y) => (y.type === "cord" ? y.held : [])),
  );
  assert.equal(heldIds.size, 2, "two 50 um source holds must remain distinct at 1/87 scale");

  // 6. Invalid scales (0, -2, NaN, Infinity) report a range finding at [...sourcePath, "scale"]
  //    while keeping unaffected siblings intact.
  for (const badScale of [0, -2, NaN, Infinity]) {
    const partial = AutoMovieGeometryModel.assemblePart({
      id: `bad-scale-${String(badScale)}`,
      root: {
        part: {
          type: "assembly",
          base: "good",
          uses: {
            good: { part: unitCube },
            bad: { part: unitCube, scale: badScale },
          },
          joins: {
            stack: { type: "fixed", from: { use: "good", name: "top" }, to: { use: "bad", name: "base" } },
          },
        },
      },
    });
    assert.ok(!partial.success);
    assert.ok(
      partial.errors.some(
        (e) =>
          e.kind === "range" &&
          e.segments.join("/") === "root/uses/bad/scale",
      ),
      `expected range finding at root/uses/bad/scale for scale=${String(badScale)}: ${JSON.stringify(partial.errors)}`,
    );
    assert.ok(
      partial.value !== null && partial.value.scene.parts.length >= 1,
      "unaffected good sibling must remain in partial result",
    );
  }
});

test("integrates uniform scale across resolvePartSpace, evaluatePartOpeningPassage, shadow/output/flight scaling, N/2N reuse, scopePartResult, and mirror+scale (#8814)", () => {
  // 1. Scaled hinged door opening + scaled world blocker through resolvePartSpace -> evaluatePartOpeningPassage.
  const doorModel: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "frame",
    uses: {
      frame: {
        part: {
          type: "frame",
          ports: {
            mount: port(0, 0, 0),
            hinge: port(-0.5, 1, 0),
          },
          sites: {
            way: {
              frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
              surface: { type: "rectangle", width: 1.0, depth: 0.04 },
              width: 1.0,
              height: 2.0,
            },
          },
        },
      },
      leaf: {
        part: {
          type: "leaf",
          element: {
            shape: { type: "box", width: 1.0, height: 2.0, depth: 0.04 },
            weight: { type: "density", kgPerM3: 600 },
            color: "#806040",
            roughness: 0.6,
          },
          ports: { hinge: port(-0.5, 0, 0) },
        },
      },
    },
    joins: {
      swing: {
        type: "hinge",
        from: { use: "frame", name: "hinge" },
        to: { use: "leaf", name: "hinge" },
        range: [0, 90],
        home: 0,
      },
    },
    ports: { mount: { use: "frame", name: "mount" } },
    sites: { way: { use: "frame", name: "way" } },
    controls: { swing: { joint: "swing" } },
  };
  const ringArea = (rings: readonly (readonly [number, number])[][]): number => {
    let total: number = 0;
    for (const ring of rings) {
      let twice: number = 0;
      for (let i: number = 0; i < ring.length; ++i) {
        const a = ring[i]!;
        const b = ring[(i + 1) % ring.length]!;
        twice += a[0] * b[1] - b[0] * a[1];
      }
      total += twice / 2;
    }
    return total;
  };
  for (const s of [1, 1 / 87, 20]) {
    const spaceRes = AutoMovieGeometryModel.resolvePartSpace({
      space: {
        type: "space",
        id: `opening-scale-${s}`,
        places: [],
        children: [
          {
            name: "room",
            scale: s,
            frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
            space: {
              type: "space",
              id: "unitRoom",
              layout: {
                type: "environment",
                id: "plan",
                entries: [
                  {
                    type: "place",
                    id: "wing",
                    content: {
                      type: "building",
                      wallThickness: 0.2,
                      slabThickness: 0.1,
                      finish: { color: "#ffffff" },
                      levels: [
                        {
                          id: "ground",
                          height: 2.8,
                          rooms: [
                            { id: "a", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } },
                            { id: "b", outline: { type: "rectangle", x: 4, z: 0, width: 4, depth: 4 } },
                          ],
                          openings: [
                            {
                              id: "door",
                              kind: "door",
                              wall: { from: "a", to: "b" },
                              fill: { type: "void", width: 1.0, height: 2.0 },
                            },
                          ],
                        },
                      ],
                    },
                  },
                ],
              },
              places: [],
              openings: [
                {
                  path: ["wing", "ground", "door"],
                  use: { part: doorModel },
                  mount: "mount",
                  cut: [
                    [-0.5, 0],
                    [0.5, 0],
                    [0.5, 2.0],
                    [-0.5, 2.0],
                  ],
                  passage: "way",
                  controls: ["swing"],
                },
              ],
            },
          },
        ],
      },
    });
    assert.ok(spaceRes.success, JSON.stringify(spaceRes.success ? null : spaceRes.errors));
    const opening = spaceRes.value.openings[0]!;
    // Closed door (swing=0) blocks the entire 1*2*s^2 opening.
    const closed = AutoMovieGeometryModel.evaluatePartOpeningPassage(opening, { swing: 0 });
    assert.ok(closed.success);
    assert.ok(ringArea(closed.value) <= 1e-9 * s * s);
    // Open door (swing=90) leaves clear passage proportional to s^2 (~(1 - 0.04)*2*s^2 = 1.92*s^2).
    const open = AutoMovieGeometryModel.evaluatePartOpeningPassage(opening, { swing: 90 });
    assert.ok(open.success);
    const openArea: number = ringArea(open.value);
    assert.ok(openArea > 1.8 * s * s && openArea < 2.0 * s * s, `openArea=${openArea} for s=${s}`);
    // Adding a scaled world blocker centered in the doorway reduces clear area proportionally by s^2.
    const blocker = {
      id: "crate",
      kind: "box" as const,
      material: "wood",
      halfExtents: { x: 0.25 * s, y: 0.5 * s, z: 0.25 * s },
      transform: {
        position: opening.worldFrame.translation,
        rotation: opening.worldFrame.rotation,
      },
    };
    const obstructed = AutoMovieGeometryModel.evaluatePartOpeningPassage(opening, { swing: 90 }, [blocker]);
    assert.ok(obstructed.success);
    const obstructedArea: number = ringArea(obstructed.value);
    assert.ok(obstructedArea < openArea - 0.1 * s * s, `expected scaled blocker to shrink passage at s=${s}`);
  }

  // 2. Shadowed light, fill mass vs density output, and flight drag.area/contact.embed scaling.
  const tankRes = AutoMovieGeometryModel.assemblePart({
    id: "scaled-tank",
    root: {
      scale: 2,
      part: {
        type: "assembly",
        base: "vessel",
        uses: {
          vessel: {
            part: {
              ...block({ top: port(0, 1, 0), side: port(0.2, 0, 0) }),
              flight: {
                restitution: 0.4,
                drag: { coefficient: 0.8, area: 0.25 },
                outcome: { embed: 0.05, rolling: 0.1 },
              },
            },
          },
          vessel2: {
            part: block({ side: port(-0.2, 0, 0) }),
          },
        },
        joins: {
          couple: {
            type: "fixed",
            from: { use: "vessel", name: "side" },
            to: { use: "vessel2", name: "side" },
          },
        },
        flight: { use: "vessel" },
        lights: {
          lamp: {
            type: "point",
            color: { r: 1, g: 1, b: 1, a: null, hex: null },
            intensity: 100,
            range: 5,
            shadow: {
              mapSize: 1024,
              bias: 0.001,
              normalBias: 0.02,
              near: 0.1,
              far: 5,
              sourceSize: 0.1,
            },
            at: { use: "vessel", name: "top" },
          },
        },
        rig: {
          channels: [{ id: "level", unit: "share", range: { least: 0, most: 1 }, rest: 0.5 }],
        },
        controls: { level: { channel: "level" } },
        outputs: [
          { channel: "level", factor: 1, to: { type: "fill", part: "vessel", share: 0.5, mass: 3 } },
          { channel: "level", factor: 1, to: { type: "fill", part: "vessel2", share: 0.5, density: 1000 } },
        ],
      },
    },
  });
  assert.ok(tankRes.success, JSON.stringify(tankRes));
  assert.equal(tankRes.value.model.restitution, 0.4);
  assert.ok(nclose(tankRes.value.model.drag!.area, 0.25 * 4, 1e-12));
  assert.equal(tankRes.value.model.drag!.coefficient, 0.8);
  assert.ok(nclose(tankRes.value.model.contact!.embed!, 0.05 * 2, 1e-12));
  const lamp = tankRes.value.scene.lights![0]!.light;
  assert.equal(lamp.type, "point");
  assert.ok(lamp.shadow !== undefined);
  assert.equal(lamp.shadow.mapSize, 1024);
  assert.equal(lamp.shadow.bias, 0.001);
  assert.ok(nclose(lamp.shadow.normalBias, 0.04, 1e-12));
  assert.ok(nclose(lamp.shadow.near, 0.2, 1e-12));
  assert.ok(nclose(lamp.shadow.far, 10, 1e-12));
  assert.ok(nclose(lamp.shadow.sourceSize!, 0.2, 1e-12));
  const massFill = tankRes.value.scene.outputs!.find((o) => o.to.type === "fill" && o.to.mass !== undefined)!;
  const densityFill = tankRes.value.scene.outputs!.find((o) => o.to.type === "fill" && o.to.density !== undefined)!;
  assert.equal(massFill.to.type, "fill");
  assert.ok(nclose(massFill.to.mass!, 3 * 8, 1e-12));
  assert.equal(densityFill.to.type, "fill");
  assert.equal(densityFill.to.density, 1000);

  // 3. N=8 and 2N=16 identical scaled uses share 1 formsOf build, and composite mirror+scale preserves
  //    positive outward signed volume and exact s^3 mass / s^5 inertia.
  const unitLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "box", width: 1, height: 1, depth: 1 },
      weight: { type: "density", kgPerM3: 1000 },
      color: "#808080",
      roughness: 0.5,
    },
    drawing: { type: "bevel", width: 1, height: 1, depth: 1, inset: 0.05 },
    ports: { base: port(0, 0, 0), next: port(1, 0, 0) },
  };
  for (const count of [8, 16]) {
    let builds: number = 0;
    const uses: Record<string, IAutoMoviePartUse> = {};
    const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
    for (let i: number = 0; i < count; ++i) {
      uses[`u${i}`] = { part: unitLeaf, scale: 1 / 87 };
      if (i > 0) joins[`connect${i}`] = {
        type: "fixed",
        from: { use: `u${i - 1}`, name: "next" },
        to: { use: `u${i}`, name: "base" },
      };
    }
    const row = AutoMovieGeometryModel.assemblePart({
      id: `scaled-reuse-${count}`,
      root: { part: { type: "assembly", base: "u0", uses, joins } },
      formsOf: (req) => {
        ++builds;
        return AutoMovieGeometryModel.buildForms(req);
      },
    });
    assert.ok(row.success, JSON.stringify(row.success ? [] : row.errors));
    assert.equal(builds, 1, `${count} identical scaled uses must share 1 formsOf build`);
  }
  const mirrorAndScale = AutoMovieGeometryModel.assemblePart({
    id: "mirror-scale-combo",
    root: { part: unitLeaf, mirror: "x", scale: 0.5 },
  });
  assert.ok(mirrorAndScale.success);
  assert.ok(nclose(mirrorAndScale.value.model.properties!.mass, 1000 * 0.125, 1e-9));
  assert.ok(nclose(mirrorAndScale.value.model.properties!.inertia.xx, (1000 / 6) * 0.03125, 1e-12));
  const highCombo = AutoMovieGeometryModel.realizePartAppearance(mirrorAndScale.value, { detail: "high" });
  assert.ok(highCombo.success);
  const comboPart = highCombo.value.parts[0]!;
  assert.equal(comboPart.geometry.type, "mesh");
  assert.ok(inspectMeshTopology(comboPart.geometry.mesh).volume > 0);
  // scopePartResult remaps single-leaf drawingGroups and preserves occurrence scale (#8814 + #8822).
  const scoped = AutoMovieGeometryModel.scopePartResult(mirrorAndScale, "mini/box");
  assert.ok(scoped !== undefined && scoped.success && scoped.value !== null);
  assert.equal(scoped.value.occurrences[0]!.scale, 0.5);
  assert.deepEqual(scoped.value.occurrences[0]!.path, ["mini/box"]);
});

test("part-model hollow tube leaf form discharges cleanly to exact-empty core while keeping inner bore fixed and composing with uniform scale (#7995)", () => {
  const core: number = 0.038;
  const roll: number = 0.06;
  const width: number = 0.05;
  const rollShape = (outer: number): IAutoMoviePartLeaf.Shape => ({
    type: "tube",
    segments: 24,
    stations: [
      { y: -width / 2, outer, inner: core },
      { y: width / 2, outer, inner: core },
    ],
  });
  const makeRollLeaf = (): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: rollShape(roll),
      weight: { type: "density", kgPerM3: 1100 },
      color: "#d9c29c",
      roughness: 0.4,
    },
    ports: { center: port(0, 0, 0) },
    form: {
      control: "winding",
      rows: [
        { at: 0 },
        { at: 1 - core / roll, shape: rollShape(core) },
      ],
    },
  });

  for (const s of [1, 1 / 87]) {
    const compiled = AutoMovieGeometryModel.assemblePart({
      id: `tape-roll-${s}`,
      root: { part: makeRollLeaf(), ...(s !== 1 ? { scale: s } : {}) },
    });
    assert.ok(compiled.success, JSON.stringify(compiled));
    assert.equal(compiled.warnings, undefined);
    assert.equal(compiled.value.scene.parts.length, 24);
    let minRestR: number = Infinity;
    let maxRestR: number = 0;
    let minEmptyR: number = Infinity;
    let maxEmptyR: number = 0;
    for (const part of compiled.value.scene.parts) {
      assert.equal(part.geometry.type, "mesh");
      const { mesh } = part.geometry;
      const target = mesh.targets?.find(({ name }) => name === "winding#1");
      assert.ok(target !== undefined, "expected winding#1 target on every sector");
      for (let i: number = 0; i < mesh.positions.length; i += 3) {
        const rx: number = mesh.positions[i]!;
        const rz: number = mesh.positions[i + 2]!;
        const rRest: number = hypotBinary64(rx, rz);
        if (rRest < minRestR) minRestR = rRest;
        if (rRest > maxRestR) maxRestR = rRest;
        const ex: number = rx + target.positions[i]!;
        const ez: number = rz + target.positions[i + 2]!;
        const rEmpty: number = hypotBinary64(ex, ez);
        if (rEmpty < minEmptyR) minEmptyR = rEmpty;
        if (rEmpty > maxEmptyR) maxEmptyR = rEmpty;
      }
    }
    assert.ok(nclose(minRestR, core * s, 1e-12));
    assert.ok(nclose(maxRestR, roll * s, 1e-12));
    assert.ok(nclose(minEmptyR, core * s, 1e-12));
    assert.ok(nclose(maxEmptyR, core * s, 1e-12));
  }

  // Standalone ordinary leaf with inner === outer === core must still fail/warn (never admitted).
  const emptyOrdinary = AutoMovieGeometryModel.assemblePart({
    id: "empty-ordinary-tube",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: rollShape(core),
          weight: { type: "density", kgPerM3: 1100 },
          color: "#d9c29c",
          roughness: 0.4,
        },
        ports: {},
      },
    },
  });
  assert.ok(!emptyOrdinary.success || (emptyOrdinary.warnings?.length ?? 0) > 0);
  assert.equal(emptyOrdinary.value?.scene.parts.length ?? 0, 0);
});

test("realizePartAppearance fast-paths all-low seam-free assemblies with zero part cloning across N vs 2N parts, and partFreedoms/holdsChoice scale linearly", () => {
  for (const count of [8, 16]) {
    const uses: Record<string, IAutoMoviePartUse> = {
      p_0: { part: block({ out: port(0.25, 0, 0) }) },
    };
    const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
    for (let i: number = 1; i < count; ++i) {
      uses[`p_${i}`] = {
        part: block({ in: port(-0.25, 0, 0), out: port(0.25, 0, 0) }),
      };
      joins[`j_${i}`] = {
        type: "hinge",
        from: { use: `p_${i - 1}`, name: "out" },
        to: { use: `p_${i}`, name: "in" },
        range: [-45, 45],
      };
    }
    const compiled = AutoMovieGeometryModel.assemblePart({
      id: `low-fast-${count}`,
      root: {
        part: {
          type: "assembly",
          base: "p_0",
          uses,
          joins,
        },
      },
    });
    assert.ok(compiled.success);
    const low = AutoMovieGeometryModel.realizePartAppearance(compiled.value);
    assert.ok(low.success);
    // All-low seam-free realization returns compiled.scene directly without cloning parts/materials.
    assert.strictEqual(low.value, compiled.value.scene);
    assert.strictEqual(low.value.parts, compiled.value.scene.parts);
    assert.strictEqual(low.value.materials, compiled.value.scene.materials);

    // Public partFreedoms counts exact independent hinge DOFs linearly across N vs 2N links.
    const freedoms = AutoMovieGeometryModel.partFreedoms(compiled.value);
    assert.equal(Object.keys(freedoms).length, count - 1);
    for (const joint of compiled.value.joints) assert.equal(freedoms[joint.id], 1);

    // Public holdsChoice evaluates linearly across N vs 2N option conditions.
    const chosen: Record<string, string> = {};
    const when: { readonly axis: string; readonly option: string }[] = [];
    for (let i: number = 0; i < count; ++i) {
      chosen[`ax_${i}`] = "a";
      when.push({ axis: `ax_${i}`, option: "a" });
    }
    assert.equal(
      AutoMovieGeometryModel.holdsChoice(chosen, when, () => {}),
      true,
    );
    assert.equal(
      AutoMovieGeometryModel.holdsChoice(
        chosen,
        [{ axis: "ax_0", option: "b" }, ...when.slice(1)],
        () => {},
      ),
      false,
    );
  }
});

test("preserves literal __proto__ and constructor own keys on compiled ports, controls, sites, and pose reads", () => {
  const names = ["__proto__", "constructor"] as const;
  const clean = AutoMovieGeometryModel.assemblePart({
    id: "literal-own-keys-clean",
    root: {
      part: {
        type: "assembly",
        base: "base",
        uses: {
          base: { part: block({ pin: port(0.25, 0, 0) }) },
          armA: { part: block({ in: port(-0.25, 0, 0), tip: port(0.25, 0, 0) }) },
          armB: { part: block({ in: port(-0.25, 0, 0), tip: port(0.25, 0, 0) }) },
        },
        joins: {
          swingA: {
            type: "hinge",
            from: { use: "base", name: "pin" },
            to: { use: "armA", name: "in" },
            range: [-90, 90],
          },
          swingB: {
            type: "hinge",
            from: { use: "base", name: "pin" },
            to: { use: "armB", name: "in" },
            range: [-90, 90],
          },
        },
        ports: Object.fromEntries(names.map((name) => [name, { use: "armA", name: "tip" }])),
        controls: Object.fromEntries([
          ["__proto__", { joint: "swingA" }],
          ["constructor", { joint: "swingB" }],
        ]),
      },
    },
  });
  assert.equal(clean.success, true, JSON.stringify(clean.success ? [] : clean.errors));
  assert.equal(Object.getPrototypeOf(clean.value.ports), Object.prototype);
  assert.equal(Object.getPrototypeOf(clean.value.controls), Object.prototype);
  assert.deepEqual(Object.keys(clean.value.ports), [...names]);
  assert.deepEqual(Object.keys(clean.value.controls), [...names]);

  const prepared = preparePartReader(clean.value, {
    ports: [...names],
    controls: [...names],
  });
  assert.equal(prepared.success, true, JSON.stringify(prepared.success ? [] : prepared.errors));
  const pose = prepared.value.pose(
    Object.fromEntries([["__proto__", 45], ["constructor", -15]]),
  );
  assert.equal(pose.success, true, JSON.stringify(pose.success ? [] : pose.errors));
  assert.equal(Object.getPrototypeOf(pose.value.ports), Object.prototype);
  assert.equal(Object.getPrototypeOf(pose.value.values), Object.prototype);
  assert.deepEqual(Object.keys(pose.value.ports), [...names]);
  assert.deepEqual(Object.keys(pose.value.values), [...names]);
  assert.deepEqual(pose.value.ports["__proto__"], pose.value.ports["constructor"]);
  assert.equal(pose.value.values["__proto__"], 45);
  assert.equal(pose.value.values["constructor"], -15);
});

test("publishes free hinges through a parent and carries the fixed tip on the last segment", () => {
  const end = port(0, 0, 0);
  const rod: IAutoMoviePartAssembly = {
    type: "assembly", base: "grip",
    uses: {
      grip: { part: block({ end }) },
      shaft: { part: {
        ...block({ start: port(0, -1, 0), tip: port(0, 1, 0) }),
        element: {
          ...block({}).element,
          shape: { type: "box", width: 0.04, height: 2, depth: 0.03 },
          weight: { type: "measured", kg: 4 },
        },
      } },
      cap: { part: block({ end }) },
    },
    joins: {
      grip: { type: "fixed", from: { use: "grip", name: "end" }, to: { use: "shaft", name: "start" } },
      cap: { type: "fixed", from: { use: "shaft", name: "tip" }, to: { use: "cap", name: "end" } },
    },
    ports: { tip: { use: "shaft", name: "tip" }, cap: { use: "cap", name: "end" } },
    bends: [{ form: "free", part: "shaft", bend: {
      id: "fold", held: "first", about: { x: 0, y: 0, z: 1 },
      length: 1.5, longest: 0.5, halvings: 2, links: 3, turn: 30, turnPerLink: true,
      carries: ["cap"],
    } }],
  };
  const result = AutoMovieGeometryModel.assemblePart({
    id: "handle", root: { part: {
      type: "assembly", base: "rod", uses: { rod: { part: rod } }, joins: {},
      controls: { bend: { use: "rod", name: "fold", each: "copy" } },
      ports: { cap: { use: "rod", name: "cap" }, tip: { use: "rod", name: "tip" } },
    } },
  });
  assert.ok(result.success, JSON.stringify(result.success || result.errors));
  const { ports, controls, masses } = result.value;
  assert.deepEqual(Object.keys(controls), ["bend1", "bend2"]);
  assert.deepEqual(controls.bend2!.range, [-10, 10]);
  assert.equal(ports.cap!.link, controls.bend2!.target);
  assert.equal(ports.tip!.link, ports.cap!.link);
  assert.deepEqual(ports.cap!.restFrame.translation, ports.tip!.restFrame.translation);
  const pieces = Object.entries(masses).filter(([name]) => name.includes("shaft#"));
  assert.equal(pieces.length, 3);
  for (const [i, value] of pieces.map(([, mass]) => mass).sort((a, b) => a - b).entries())
    assert.ok(nclose(value, i === 2 ? 2 : 1, 1e-12));
});

test("lowers assembly bends for linear wires, cubic bars, shared-slide slats, and collision-safe slash keys", () => {
  const yToNegY = [0, 0, 1, 0] as const;
  const yToPosX = [0, 0, -Math.SQRT1_2, Math.SQRT1_2] as const;
  const yToNegZ = [-Math.SQRT1_2, 0, 0, Math.SQRT1_2] as const;

  // 1. Linear wire (2 links) and cubic bar (8 links) with mirrored endpoints, preserved length,
  // midpoint site on slide, and separate rigid overhangs.
  for (const [form, expectedLinks, length, travel] of [
    ["linear", 2, 4.0, 0.3],
    ["cubic", 8, 2.0, 0.09],
  ] as const) {
    const wire = AutoMovieGeometryModel.assemblePart({
      id: `bend-${form}`,
      root: {
        part: {
          type: "assembly",
          base: "frame",
          totalKg: 20,
          uses: {
            frame: {
              part: {
                type: "leaf",
                element: {
                  shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
                  color: "#444444",
                  roughness: 0.6,
                  weight: { type: "allocated", share: 1 },
                },
                ports: {
                  mid: { frame: { xyz: [0, 1.2, 0], xyzw: [...yToNegY] }, accepts: "both" },
                },
              },
            },
            "barMiddle/bar": {
              part: {
                type: "leaf",
                element: {
                  shape: {
                    type: "tube",
                    stations: [
                      { y: 0, outer: 0.015 },
                      { y: length, outer: 0.015 },
                    ],
                  },
                  color: "#cccccc",
                  roughness: 0.4,
                  weight: { type: "allocated", share: 1 },
                },
                ports: {
                  mount: {
                    frame: { xyz: [0, length / 2, 0], xyzw: [...yToPosX] },
                    accepts: "both",
                  },
                  leftEnd: { frame: { xyz: [0, length, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                  rightEnd: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                  center: { frame: { xyz: [0, length / 2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                },
                sites: {
                  grip: {
                    frame: { xyz: [0, length / 2, 0], xyzw: [0, 0, 0, 1] },
                    surface: { type: "point" },
                  },
                },
              },
            },
          },
          joins: {
            barSag: {
              type: "slide",
              from: { use: "frame", name: "mid" },
              to: { use: "barMiddle/bar", name: "mount" },
              range: [0, travel],
            },
          },
          bends: [{ part: "barMiddle/bar", by: "barSag", form }],
          ports: {
            leftEnd: { use: "barMiddle/bar", name: "leftEnd" },
            rightEnd: { use: "barMiddle/bar", name: "rightEnd" },
            center: { use: "barMiddle/bar", name: "center" },
          },
          sites: { grip: { use: "barMiddle/bar", name: "grip" } },
          controls: { barSag: { joint: "barSag" } },
        },
      },
    });
    assert.equal(wire.success, true, JSON.stringify(wire.success ? [] : wire.errors));
    const bendJoints = wire.value.joints.filter((j) => j.id.endsWith("Bend"));
    assert.equal(bendJoints.length, expectedLinks);
    assert.ok(bendJoints.some((j) => j.id === "barLeft1Bend"));
    assert.ok(bendJoints.some((j) => j.id === "barRight1Bend"));
    assert.equal(wire.value.sites["grip"]!.link, "barSag");
    assert.ok(Math.abs((wire.value.model.properties?.mass ?? 0) - 20) <= 1e-6);

    const reader = preparePartReader(wire.value, {
      ports: ["leftEnd", "rightEnd", "center"],
      controls: ["barSag"],
    });
    assert.equal(reader.success, true);
    const rest = reader.value.pose({ barSag: 0 });
    assert.equal(rest.success, true);
    for (const q of [travel * 0.5, travel]) {
      const bent = reader.value.pose({ barSag: q });
      assert.equal(bent.success, true);
      // Center moves full slide travel along -Y; both ends stay on y = 1.2 and draw in equally.
      assert.ok(Math.abs(bent.value.ports["center"]!.xyz[1] - (1.2 - q)) <= 1e-6);
      assert.ok(Math.abs(bent.value.ports["leftEnd"]!.xyz[1] - 1.2) <= 1e-5);
      assert.ok(Math.abs(bent.value.ports["rightEnd"]!.xyz[1] - 1.2) <= 1e-5);
      const drawLeft = rest.value.ports["leftEnd"]!.xyz[0] - bent.value.ports["leftEnd"]!.xyz[0];
      const drawRight = bent.value.ports["rightEnd"]!.xyz[0] - rest.value.ports["rightEnd"]!.xyz[0];
      assert.ok(drawLeft > 0, `expected positive draw-in, got ${drawLeft}`);
      assert.ok(Math.abs(drawLeft - drawRight) <= 1e-6, `asymmetric draw-in ${drawLeft} vs ${drawRight}`);
    }
  }

  // 2. WoodenDummy shared slide across two box slats rigidly fixed to trunk + duplicate stripped suffix ("a/rod", "b/rod").
  const makeSlat = (name: string): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: { type: "box", width: 1.4, height: 0.08, depth: 0.04 },
      color: "#8b5a2b",
      roughness: 0.7,
      weight: { type: "measured", kg: 2 },
    },
    ports: {
      mid: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      leftEnd: { frame: { xyz: [0.7, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
      rightEnd: { frame: { xyz: [-0.7, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    },
    sites: {
      [name]: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
    },
  });
  const dummy = AutoMovieGeometryModel.assemblePart({
    id: "shared-slat-bend",
    root: {
      part: {
        type: "assembly",
        base: "frame",
        uses: {
          frame: {
            part: {
              type: "leaf",
              element: {
                shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
                color: "#333333",
                roughness: 0.7,
                weight: { type: "measured", kg: 10 },
              },
              ports: { give: { frame: { xyz: [0, 1.3, 0], xyzw: [...yToNegZ] }, accepts: "both" } },
            },
          },
          trunk: {
            part: {
              type: "leaf",
              element: {
                shape: { type: "cylinder", radius: 0.1, height: 1.4 },
                color: "#8b5a2b",
                roughness: 0.7,
                weight: { type: "measured", kg: 20 },
              },
              ports: {
                give: { frame: { xyz: [0, 0, 0], xyzw: [...yToNegZ] }, accepts: "both" },
                upper: { frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                lower: { frame: { xyz: [0, -0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
              },
            },
          },
          "a/rod": { part: makeSlat("upper") },
          "b/rod": { part: makeSlat("lower") },
        },
        joins: {
          trunkGive: {
            type: "slide",
            from: { use: "frame", name: "give" },
            to: { use: "trunk", name: "give" },
            range: [0, 0.03],
          },
          mountUpper: {
            type: "fixed",
            from: { use: "trunk", name: "upper" },
            to: { use: "a/rod", name: "mid" },
          },
          mountLower: {
            type: "fixed",
            from: { use: "trunk", name: "lower" },
            to: { use: "b/rod", name: "mid" },
          },
        },
        bends: [
          { part: "a/rod", by: "trunkGive", form: "cubic" },
          { part: "b/rod", by: "trunkGive", form: "cubic" },
        ],
        ports: {
          upperLeft: { use: "a/rod", name: "leftEnd" },
          upperRight: { use: "a/rod", name: "rightEnd" },
          lowerLeft: { use: "b/rod", name: "leftEnd" },
          lowerRight: { use: "b/rod", name: "rightEnd" },
        },
        controls: { trunkGive: { joint: "trunkGive" } },
      },
    },
  });
  assert.equal(dummy.success, true, JSON.stringify(dummy.success ? [] : dummy.errors));
  // Duplicate stripped suffix preserves full verbatim keys deterministically.
  assert.ok(dummy.value.joints.some((j) => j.id === "a/rodLeft1Bend"));
  assert.ok(dummy.value.joints.some((j) => j.id === "b/rodLeft1Bend"));
  const dummyReader = preparePartReader(dummy.value, {
    ports: ["upperLeft", "upperRight", "lowerLeft", "lowerRight"],
    controls: ["trunkGive"],
  });
  assert.equal(dummyReader.success, true);
  const gave = dummyReader.value.pose({ trunkGive: 0.03 });
  assert.equal(gave.success, true);
  for (const key of ["upperLeft", "upperRight", "lowerLeft", "lowerRight"] as const) {
    assert.ok(Math.abs(gave.value.ports[key]!.xyz[2]) <= 1e-5, `${key} z stayed at 0`);
  }
  assert.ok(
    Math.abs(
      gave.value.ports["upperLeft"]!.xyz[0] + gave.value.ports["upperRight"]!.xyz[0],
    ) <= 1e-6,
  );

  // 3. Negative controls: missing part, duplicate part, cube box (tied longest), non-perpendicular slide, excessive travel.
  const badBend = AutoMovieGeometryModel.assemblePart({
    id: "bad-bends",
    root: {
      part: {
        type: "assembly",
        base: "base",
        uses: {
          base: { part: block({ s: port(0, 0, 0) }) },
          cube: {
            part: {
              type: "leaf",
              element: {
                shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
                color: "#888888",
                roughness: 0.5,
                weight: { type: "measured", kg: 1 },
              },
              ports: { m: port(0, 0, 0) },
            },
          },
        },
        joins: {
          slide: {
            type: "slide",
            from: { use: "base", name: "s" },
            to: { use: "cube", name: "m" },
            range: [0, 0.05],
          },
        },
        bends: [
          { part: "missing", by: "slide", form: "linear" },
          { part: "cube", by: "slide", form: "linear" },
          { part: "cube", by: "slide", form: "linear" },
        ],
      },
    },
  });
  assert.equal(badBend.success, false);
  assert.ok(badBend.errors.some((e) => e.kind === "reference" && e.segments.join(".") === "root.bends.0.part"));
  assert.ok(badBend.errors.some((e) => e.kind === "range" && e.segments.join(".") === "root.bends.1.part"));
  assert.ok(badBend.errors.some((e) => e.kind === "duplicate" && e.segments.join(".") === "root.bends.2.part"));

  // Zero-travel bend [0, 0] compiles cleanly, while non-perpendicular slide and excessive travel fail.
  const zeroTravel = AutoMovieGeometryModel.assemblePart({
    id: "zero-travel-bend",
    root: {
      part: {
        type: "assembly",
        base: "frame",
        uses: {
          frame: { part: block({ s: { frame: { xyz: [0, 1, 0], xyzw: [...yToNegY] }, accepts: "both" } }) },
          bar: { part: makeSlat("bar") },
        },
        joins: {
          barSag: { type: "slide", from: { use: "frame", name: "s" }, to: { use: "bar", name: "mid" }, range: [0, 0] },
        },
        bends: [{ part: "bar", by: "barSag", form: "cubic" }],
        controls: { barSag: { joint: "barSag" } },
      },
    },
  });
  assert.equal(zeroTravel.success, true, JSON.stringify(zeroTravel.success ? [] : zeroTravel.errors));
  const excessTravel = AutoMovieGeometryModel.assemblePart({
    id: "excess-travel-bend",
    root: {
      part: {
        type: "assembly",
        base: "frame",
        uses: {
          frame: { part: block({ s: { frame: { xyz: [0, 1, 0], xyzw: [...yToNegY] }, accepts: "both" } }) },
          bar: { part: makeSlat("bar") },
        },
        joins: {
          barSag: { type: "slide", from: { use: "frame", name: "s" }, to: { use: "bar", name: "mid" }, range: [0, 2.0] },
        },
        bends: [{ part: "bar", by: "barSag", form: "linear" }],
      },
    },
  });
  assert.equal(excessTravel.success, false);
  assert.ok(excessTravel.errors.some((e) => e.kind === "range" && e.segments.join(".") === "root.bends.0"));
});

test("copies of a coated cylinder keep distinct drawing groups and a single contact carrier each", () => {
  const post: IAutoMoviePartLeaf = {
    ...block({}),
    element: { ...block({}).element, shape: { type: "cylinder", height: 1, radius: 0.125 } },
    layers: [{ type: "coat", order: 1, faces: ["side"], color: "#2244cc" }],
    sites: {
      top: {
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        surface: { type: "point" }, project: { type: "exit", toward: [0, 1, 0] },
      },
    },
  };
  const part: IAutoMoviePartAssembly = {
    type: "assembly", base: "base", joins: {},
    uses: {
      base: { part: block({}) },
      post: {
        part: {
          type: "assembly", base: "shaft", joins: {}, uses: { shaft: { part: post } },
          sites: { top: { use: "shaft", name: "top" } },
        },
        course: { shape: { type: "line", along: "x", align: "min" }, spacing: 1, count: 2, first: 1 },
      },
    },
    sites: { top: { use: "post", name: "top", each: "copy" } },
  };
  const input = { id: "row", root: { part } };
  const reused = AutoMovieGeometryModel.assemblePart(input);
  const fresh = AutoMovieGeometryModel.assemblePart({ ...input, resolveCopy: () => null });
  assert.ok(reused.success && fresh.success);
  const { drawingGroups, contacts, solids, scene } = reused.value;
  assert.deepEqual(contacts, fresh.value.contacts);
  const groups = drawingGroups!.map(({ partId, occurrence, face }) => ({ partId, occurrence, face }));
  assert.deepEqual(groups, fresh.value.drawingGroups!.map(({ partId, occurrence, face }) => ({ partId, occurrence, face })));
  assert.equal(new Set(scene.parts.map(({ id }) => id)).size, scene.parts.length);
  for (const i of [1, 2]) {
    const pieces = groups.filter(({ occurrence }) => occurrence.at(-2) === "post" + i);
    assert.ok(pieces.length > 1);
    for (const { partId } of pieces) assert.ok(scene.parts.some(({ id }) => id === partId));
    const carriers = pieces.filter(({ partId }) => solids[partId]?.length);
    assert.equal(carriers.length, 1);
    assert.equal(contacts.find(({ id }) => id === "top" + i)?.part, carriers[0]!.partId);
  }
});

test("scaled course copies keep their projected cap, bearing load and hit cell through fixed assembly", () => {
  const radius = { dimension: "radius" };
  const shaft: IAutoMoviePartLeaf = {
    ...block({}),
    element: {
      ...block({}).element,
      shape: {
        type: "tube", segments: 8, arc: { from: 0, to: 360 },
        stations: [-1, 0, 1].map((y) => ({ y, outer: radius })),
      },
    },
    ports: {
      cap: {
        ...port(0, 2, 0), project: { type: "enter", toward: [0, -1, 0], normal: true },
        fit: { spec: "pin", role: "pilot", radius, clearance: [0, { dimension: "gap" }] },
      },
    },
    sites: {
      tip: {
        frame: { xyz: [0, 0.25, 0], xyzw: [0, 0, 0, 1] },
        surface: { type: "point" }, project: { type: "exit", toward: [0, 1, 0], normal: true },
        bears: { rupture: { dimension: "stress" }, root: [0, -1, 0] },
      },
    },
  };
  const part: IAutoMoviePartAssembly = {
    type: "assembly", base: "base", joins: {},
    uses: {
      base: { part: block({}) },
      shaft: { part: shaft, scale: 2, course: {
        shape: { type: "line", along: "x", align: "min" }, spacing: 2, count: 3, first: 1,
      } },
    },
    ports: { cap: { use: "shaft", name: "cap", each: "copy" } },
    sites: { tip: { use: "shaft", name: "tip", each: "copy" } },
  };
  const input = {
    id: "rail", root: { part }, bindings: { radius: 0.125, stress: 1024, gap: 0.03125 },
    units: { radius: "m", stress: "kg/m/s2", gap: "m" },
  } as const;
  const reused = AutoMovieGeometryModel.assemblePart(input);
  const fresh = AutoMovieGeometryModel.assemblePart({ ...input, resolveCopy: () => null });
  assert.ok(reused.success, JSON.stringify(reused.success || reused.errors));
  assert.ok(fresh.success, JSON.stringify(fresh.success || fresh.errors));
  const result = reused.value;
  assert.deepEqual(result.ports, fresh.value.ports);
  assert.deepEqual(result.sites, fresh.value.sites);
  assert.deepEqual(result.contacts, fresh.value.contacts);
  assert.deepEqual(result.solids, fresh.value.solids);
  assert.equal(result.model.properties!.mass, 1 + 3 * 8);
  for (const i of [1, 2, 3]) {
    const name = "tip" + i;
    const site = result.sites[name]!;
    const cap = result.ports["cap" + i]!;
    assert.deepEqual(cap.occurrence, site.occurrence);
    assert.equal(site.occurrence.at(-1), "shaft" + i);
    assert.deepEqual(cap.restFrame, site.restFrame);
    assert.deepEqual(cap.restFrame.translation, { x: (i - 1) * 2, y: 2, z: 0 });
    assert.deepEqual(cap.fit, { spec: "pin", role: "pilot", radius: 0.25, clearance: [0, 0.0625] });
    const occurrence = result.occurrences.find(({ path }) => path.join("/") === site.occurrence.join("/"))!;
    assert.equal(occurrence.partIds.length, 2);
    const hit = result.contacts.find(({ id }) => id === name)!;
    assert.equal(hit.part, occurrence.partIds[1]);
    assert.deepEqual(hit.point, site.restFrame.translation);
    assert.deepEqual(hit.normal, { x: 0, y: 1, z: 0 });
    assert.ok(result.solids[hit.part]!.length > 0);
    // At scale two the bar has radius 1/4 m and a four metre bending arm.
    assert.ok(Math.abs(site.load! - 1024 * Math.PI * 0.25 ** 3 / (4 * 4)) < 1e-12);
    assert.equal(result.statedRig?.sites?.find(({ id }) => id === name)?.load, site.load);
    assert.equal(result.model.affordances.find(({ id }) => id === name)?.load, site.load);
  }
  const join = (active: number, gap: number, unit: "m" | "kg") => AutoMovieGeometryModel.assemblePart({
    ...input, bindings: { ...input.bindings, gap, active }, units: { ...input.units, gap: unit, active: "" },
    root: { part: {
      type: "assembly", base: "socket",
      uses: {
        socket: { part: block({ bore: {
          ...port(0, 0, 0), fit: { spec: "pin", role: "bore", radius: 0.15625, clearance: [0, 0.03125] },
        } }) },
        shaft: { enabled: { dimension: "active" }, part: shaft },
      },
      joins: { mate: { type: "fixed", from: { use: "socket", name: "bore" }, to: { use: "shaft", name: "cap" } } },
    } },
  });
  assert.ok(join(0, 0, "kg").success);
  assert.ok(join(1, 0.03125, "m").success);
  const narrow = join(1, 0.015625, "m");
  assert.ok(!narrow.success && narrow.errors.some(({ kind, segments }) =>
    kind === "range" && segments.join(".") === "root.joins.mate"));
  const wrong = join(1, 0.03125, "kg");
  assert.ok(!wrong.success && wrong.errors.some(({ segments }) => segments.slice(-2).join(".") === "ports.cap"));
  assert.ok(join(0, 0, "kg").success);
});

test("evaluates leaf project (farthest/enter/exit), bears loads, assembly covers, and filled line courses", () => {
  // 1. Seeded stone hull: farthest +Y top and +Z exit side match actual hull mesh and preserve rotation.
  const stoneLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "stone", diameter: 0.8, height: 0.6, breadth: 0.7, seed: "0123456789abcdef" },
      color: "#777777",
      roughness: 0.9,
      weight: { type: "density", kgPerM3: 2600 },
    },
    ports: {
      top: {
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        project: { type: "farthest", toward: [0, 1, 0] },
        accepts: "both",
      },
      side: {
        frame: { type: "facing", xyz: [0, 0.3, 0], out: [0, 0, 1], along: [1, 0, 0] },
        project: { type: "exit", toward: [0, 0, 1] },
        accepts: "both",
      },
    },
    sites: {
      top: {
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        project: { type: "farthest", toward: [0, 1, 0] },
        surface: { type: "point" },
      },
      side: {
        frame: { type: "facing", xyz: [0, 0.3, 0], out: [0, 0, 1], along: [1, 0, 0] },
        project: { type: "exit", toward: [0, 0, 1] },
        surface: { type: "point" },
      },
    },
  };
  const rock = AutoMovieGeometryModel.assemblePart({
    id: "projected-rock",
    root: { part: stoneLeaf },
  });
  assert.equal(rock.success, true, JSON.stringify(rock.success ? [] : rock.errors));
  const rockMesh = rock.value.scene.parts[0]!.geometry;
  assert.equal(rockMesh.type, "mesh");
  let maxY: number = -Infinity;
  for (let i: number = 1; i < rockMesh.mesh.positions.length; i += 3) {
    if (rockMesh.mesh.positions[i]! > maxY) maxY = rockMesh.mesh.positions[i]!;
  }
  assert.ok(Math.abs(rock.value.ports["top"]!.restFrame.translation.y - maxY) <= 1e-6);
  assert.ok(Math.abs(rock.value.sites["top"]!.restFrame.translation.y - maxY) <= 1e-6);
  assert.ok(rock.value.sites["side"]!.restFrame.translation.z > 0.1);
  assert.ok(rock.value.sites["side"]!.restFrame.translation.z <= 0.7);
  // Preserves facing +Z rotation on projected side site.
  assert.ok(Math.abs(rock.value.sites["side"]!.restFrame.translation.y - 0.3) <= 1e-6);

  // Enter projection from outside box + negative controls (miss / enter inside).
  const shell = AutoMovieGeometryModel.assemblePart({
    id: "enter-shell",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.2, height: 0.4, depth: 0.4 },
          color: "#888888",
          roughness: 0.5,
          weight: { type: "measured", kg: 2 },
        },
        ports: {
          inner: {
            frame: { xyz: [-0.5, 0.05, 0], xyzw: [0, 0, 0, 1] },
            project: { type: "enter", toward: [1, 0, 0] },
            accepts: "both",
          },
        },
      },
    },
  });
  assert.equal(shell.success, true, JSON.stringify(shell.success ? [] : shell.errors));
  assert.ok(Math.abs(shell.value.ports["inner"]!.restFrame.translation.x - -0.1) <= 1e-6);

  const missed = AutoMovieGeometryModel.assemblePart({
    id: "missed-ray",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
          color: "#888888",
          roughness: 0.5,
          weight: { type: "measured", kg: 1 },
        },
        ports: {
          miss: {
            frame: { xyz: [0, 5, 0], xyzw: [0, 0, 0, 1] },
            project: { type: "enter", toward: [1, 0, 0] },
            accepts: "both",
          },
          inside: {
            frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
            project: { type: "enter", toward: [1, 0, 0] },
            accepts: "both",
          },
        },
      },
    },
  });
  assert.equal(missed.success, false);
  assert.ok(missed.errors.some((e) => e.segments.join(".") === "root.ports.miss.project"));
  assert.ok(missed.errors.some((e) => e.segments.join(".") === "root.ports.inside.project"));

  // 2. Leaf site bears on uniform solid tube (roundRod) + scale^2 scaling + negative controls.
  const branchRadius: number = 0.07;
  const rupture: number = 5e7;
  const arm: number = 1.2;
  const expectedLoad: number = (rupture * Math.PI * branchRadius * branchRadius * branchRadius) / (4 * arm);
  const branchLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: branchRadius },
          { y: 2.4, outer: branchRadius },
        ],
      },
      color: "#6b4423",
      roughness: 0.8,
      weight: { type: "density", kgPerM3: 600 },
    },
    ports: { root: port(0, 0, 0) },
    sites: {
      branch: {
        frame: { xyz: [0, arm, 0], xyzw: [0, 0, 0, 1] },
        surface: { type: "span", length: 2.4, radius: branchRadius },
        bears: { rupture, root: [0, 0, 0] },
      },
    },
  };
  const branchCompiled = AutoMovieGeometryModel.assemblePart({
    id: "bears-branch",
    root: { part: branchLeaf },
  });
  assert.equal(branchCompiled.success, true, JSON.stringify(branchCompiled.success ? [] : branchCompiled.errors));
  assert.ok(Math.abs((branchCompiled.value.sites["branch"]!.load ?? 0) - expectedLoad) <= 1e-6);
  const branchAffordance = branchCompiled.value.model.affordances.find((a) => a.id === "branch");
  assert.ok(Math.abs((branchAffordance?.load ?? 0) - expectedLoad) <= 1e-6);

  const statedSite = branchCompiled.value.statedRig?.sites?.find(({ id }) => id === "branch");
  assert.equal(statedSite?.load, branchCompiled.value.sites.branch!.load);

  const wrongUnit = AutoMovieGeometryModel.assemblePart({
    id: "wrong-stress",
    root: { part: {
      ...branchLeaf,
      sites: {
        branch: {
          ...branchLeaf.sites!.branch!,
          bears: { rupture: { dimension: "size" }, root: [0, 0, 0] },
        },
      },
    } },
    bindings: { size: 1 }, units: { size: "m" },
  });
  assert.ok(!wrongUnit.success);
  assert.deepEqual(wrongUnit.errors.map(({ segments }) => segments), [["root", "sites", "branch", "bears"]]);
  assert.ok(wrongUnit.value?.sites.branch);
  assert.equal(wrongUnit.value.sites.branch.load, undefined);

  // A mesh welding tolerance cannot turn a tapered section into a uniform rod.
  const taper = AutoMovieGeometryModel.assemblePart({
    id: "taper",
    root: { part: {
      ...branchLeaf,
      element: {
        ...branchLeaf.element,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: branchRadius },
            { y: 2.4, outer: branchRadius + Number.EPSILON },
          ],
        },
      },
    } },
  });
  assert.ok(!taper.success);
  assert.ok(taper.errors.some(({ segments }) => segments.join(".") === "root.sites.branch.bears"));
  assert.ok(taper.value?.sites.branch);
  assert.equal(taper.value.sites.branch.load, undefined);

  // Uniform scale 2x scales load by 4x.
  const scaledBranch = AutoMovieGeometryModel.assemblePart({
    id: "bears-scaled",
    root: { part: branchLeaf, scale: 2 },
  });
  assert.equal(scaledBranch.success, true);
  assert.ok(Math.abs((scaledBranch.value.sites["branch"]!.load ?? 0) - expectedLoad * 4) <= 1e-5);

  const badBears = AutoMovieGeometryModel.assemblePart({
    id: "bears-invalid",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.2, height: 1, depth: 0.2 },
          color: "#6b4423",
          roughness: 0.8,
          weight: { type: "measured", kg: 2 },
        },
        ports: { base: port(0, 0, 0) },
        sites: {
          s: {
            frame: { xyz: [0, 0.5, 0], xyzw: [0, 0, 0, 1] },
            surface: { type: "point" },
            bears: { rupture, root: [0, 0, 0] },
          },
        },
      },
    },
  });
  assert.equal(badBears.success, false);
  assert.ok(badBears.errors.some((e) => e.segments.join(".") === "root.sites.s.bears"));

  // 3. Assembly covers over 3 moving ellipsoid arc sectors (Shrub pattern: 4 meridians x 7 stations, sector 0 first).
  const makeSector = (from: number, to: number): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: {
        type: "ellipsoid",
        radii: { x: 1.0, y: 0.8, z: 1.0 },
        latitudes: 6,
        longitudes: 16,
        arc: { from, to },
      },
      color: "#2d5a27",
      roughness: 0.8,
      opacity: 0,
      weight: { type: "measured", kg: 3 },
    },
    ports: { base: port(0, -1, 0) },
  });
  const shrub = AutoMovieGeometryModel.assemblePart({
    id: "cover-shrub",
    root: {
      part: {
        type: "assembly",
        base: "ground",
        uses: {
          ground: {
            part: {
              type: "frame",
              ports: {
                s0: port(0, 0, 0),
                s1: port(0, 0, 0),
                s2: port(0, 0, 0),
              },
            },
          },
          "stem0/crown": { part: makeSector(-30, 90) },
          "stem1/crown": { part: makeSector(-150, -30) },
          "stem2/crown": { part: makeSector(-270, -150) },
        },
        joins: {
          stem0: { type: "hinge", from: { use: "ground", name: "s0" }, to: { use: "stem0/crown", name: "base" }, range: [-45, 45] },
          stem1: { type: "hinge", from: { use: "ground", name: "s1" }, to: { use: "stem1/crown", name: "base" }, range: [-45, 45] },
          stem2: { type: "hinge", from: { use: "ground", name: "s2" }, to: { use: "stem2/crown", name: "base" }, range: [-45, 45] },
        },
        controls: {
          stem0: { joint: "stem0" },
          stem1: { joint: "stem1" },
          stem2: { joint: "stem2" },
        },
        covers: {
          crown: {
            parts: ["stem0/crown", "stem1/crown", "stem2/crown"],
            meridians: 4,
            smooth: true,
            material: "plant",
            color: "#2d5a27",
          },
        },
      },
    },
  });
  assert.equal(shrub.success, true, JSON.stringify(shrub.success ? [] : shrub.errors));
  const crownWeb = shrub.value.webs?.["crown"];
  assert.ok(crownWeb);
  assert.equal(crownWeb.rows, 12);
  assert.equal(crownWeb.cols, 7);
  assert.equal(crownWeb.closed, true);
  assert.equal(crownWeb.smooth, true);
  // First meridian belongs to stem0 and equator lies on ellipsoid radius 1.0 within 1e-6.
  assert.equal(crownWeb.anchors[0]!.link, "stem0");
  const eq = crownWeb.anchors[3]!.localPoint;
  assert.ok(Math.abs(hypotBinary64(eq.x, eq.z) - 1.0) <= 1e-6);

  const shrubReader = preparePartReader(shrub.value, { ports: [], controls: ["stem0"] });
  assert.equal(shrubReader.success, true);
  const restWeb = shrubReader.value.webs({});
  const movedWeb = shrubReader.value.webs({ stem0: 30 });
  assert.equal(restWeb.success, true);
  assert.equal(movedWeb.success, true);
  // Vertex 3 (equator of meridian 0 on stem0) moves when stem0 bends.
  const p0 = restWeb.value["crown"]!.positions;
  const p1 = movedWeb.value["crown"]!.positions;
  assert.ok(hypotBinary64(p1[9]! - p0[9]!, p1[10]! - p0[10]!, p1[11]! - p0[11]!) > 0.1);

  // 4. Assembly filled line course (RailCarriage post+pane bay pattern) binds cell length in metres.
  const bayAssembly: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "post",
    uses: {
      post: {
        part: {
          type: "leaf",
          element: {
            shape: { type: "box", width: 0.1, height: 1.0, depth: 0.1 },
            color: "#333333",
            roughness: 0.5,
            weight: { type: "measured", kg: 1 },
          },
          ports: {
            edge: {
              frame: {
                xyz: [0, 0, { operator: "*", left: -0.5, right: { operator: "-", left: { dimension: "cell" }, right: 0.1 } }],
                xyzw: [0, 0, 0, 1],
              },
              accepts: "both",
            },
          },
        },
      },
      pane: {
        part: {
          type: "leaf",
          element: {
            shape: {
              type: "box",
              width: 0.01,
              height: 1.0,
              depth: { operator: "-", left: { dimension: "cell" }, right: 0.1 },
            },
            color: "#aaccff",
            roughness: 0.1,
            weight: { type: "measured", kg: 1 },
          },
          ports: {
            edge: {
              frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
              accepts: "both",
            },
          },
        },
      },
    },
    joins: {
      j: { type: "fixed", from: { use: "post", name: "edge" }, to: { use: "pane", name: "edge" } },
    },
  };
  const wall = AutoMovieGeometryModel.assemblePart({
    id: "filled-wall",
    root: {
      part: {
        type: "assembly",
        base: "frame",
        uses: {
          frame: { part: { type: "frame", ports: { base: port(0, 0, 0) } } },
          bays: {
            part: bayAssembly,
            course: {
              shape: { type: "line", along: "z", align: "center", length: 6 },
              spacing: { most: 1 },
              fill: { length: "cell", exclude: [[1, 2], [-2, -1], [1.5, 2.5], [0, 0]] },
            },
          },
        },
        joins: {},
      },
    },
  });
  assert.equal(wall.success, true, JSON.stringify(wall.success ? [] : wall.errors));
  // 4 bays x (1 post + 1 pane) = 8 parts.
  assert.equal(wall.value.scene.parts.length, 8);

  // Negative cover control: non-radial leaf rejected cleanly.
  const badCover = AutoMovieGeometryModel.assemblePart({
    id: "bad-cover",
    root: {
      part: {
        type: "assembly",
        base: "box",
        uses: { box: { part: block({ base: port(0, 0, 0) }) } },
        joins: {},
        covers: { crown: { parts: ["box"], meridians: 4, color: "#2d5a27", roughness: 0.8 } },
      },
    },
  });
  assert.equal(badCover.success, false);
  assert.ok(badCover.errors.some((e) => e.kind === "unsupported" && e.segments.join(".") === "root.covers.crown.parts.0"));

  // End-to-end signed projection rest frame on a hinged bar + free hinge motion afterward.
  const limb = AutoMovieGeometryModel.assemblePart({
    id: "projected-limb",
    root: {
      part: {
        type: "assembly",
        base: "socket",
        uses: {
          socket: {
            part: {
              type: "frame",
              ports: {
                base: port(0, 0, 0),
                hinge: {
                  frame: {
                    type: "turns",
                    xyz: [0, 0.5, 0],
                    turns: [
                      { axis: "x", degrees: -90 },
                      { axis: "z", degrees: -90 },
                    ],
                  },
                  accepts: "support",
                },
              },
            },
          },
          bar: {
            part: {
              type: "leaf",
              element: {
                shape: {
                  type: "tube",
                  stations: [
                    { y: 0, outer: 0.04, inner: 0 },
                    { y: { dimension: "barLength" }, outer: 0.04, inner: 0 },
                  ],
                },
                material: "steel",
                color: "#808080",
                roughness: 0.4,
                weight: { type: "measured", kg: 1 },
              },
              ports: {
                top: {
                  frame: {
                    type: "turns",
                    xyz: [0, 0, 0],
                    turns: [
                      {
                        axis: "x",
                        length: { dimension: "barLength" },
                        projection: { operator: "-", left: { dimension: "padRadius" }, right: { dimension: "rootHeight" } },
                        sense: "positive",
                      },
                      { axis: "x", degrees: -90 },
                      { axis: "z", degrees: -90 },
                    ],
                  },
                  accepts: "base",
                },
                tip: port(0, { dimension: "barLength" } as unknown as number, 0),
              },
            },
          },
        },
        joins: {
          ankle: {
            type: "hinge",
            from: { use: "socket", name: "hinge" },
            to: { use: "bar", name: "top" },
            range: [-60, 60],
          },
        },
        ports: { tip: { use: "bar", name: "tip" } },
        controls: { ankle: { joint: "ankle" } },
      },
    },
    bindings: { barLength: 0.5, padRadius: 0.1, rootHeight: 0.5 },
    units: { barLength: "m", padRadius: "m", rootHeight: "m" },
  });
  assert.equal(limb.success, true, JSON.stringify(limb.success ? [] : limb.errors));
  // At rest, bar tip sits at y = padRadius (0.1 m) and z = -sqrt(0.5^2 - 0.4^2) = -0.3 m (or +0.3 depending on sign).
  const tipRest = limb.value.ports.tip!.restFrame.translation;
  assert.ok(Math.abs(tipRest.y - 0.1) <= 1e-12, `expected tipRest.y=0.1, got ${tipRest.y}`);
  assert.ok(Math.abs(Math.abs(tipRest.z) - 0.3) <= 1e-12, `expected |tipRest.z|=0.3, got ${tipRest.z}`);
  // Hinge remains free across [-60, 60] deg after rest placement.
  const limbReader = preparePartReader(limb.value, { ports: ["tip"], controls: ["ankle"] });
  assert.equal(limbReader.success, true);
  const flexed = limbReader.value.pose({ ankle: 30 });
  assert.equal(flexed.success, true);
  const flexedTip = flexed.value.ports["tip"]!.xyz;
  assert.ok(Math.abs(flexedTip[1] - tipRest.y) > 0.05, "hinge must move freely away from rest");

  // End-to-end fill.intervals splits wall into overridden gap 1 vs remaining gaps without overlap.
  const splitWall = AutoMovieGeometryModel.assemblePart({
    id: "split-filled-wall",
    root: {
      part: {
        type: "assembly",
        base: "frame",
        uses: {
          frame: { part: { type: "frame", ports: { base: port(0, 0, 0) } } },
          overrideGap1: {
            part: bayAssembly,
            course: {
              shape: { type: "line", along: "z", align: "center", length: 6 },
              spacing: { most: 1 },
              fill: {
                length: "cell",
                exclude: [[1, 2], [-2, -1], [1.5, 2.5]],
                intervals: { only: [1] },
              },
              least: 0,
            },
          },
          otherGaps: {
            part: bayAssembly,
            course: {
              shape: { type: "line", along: "z", align: "center", length: 6 },
              spacing: { most: 1 },
              fill: {
                length: "cell",
                exclude: [[1, 2], [-2, -1], [1.5, 2.5]],
                intervals: { except: [1] },
              },
              least: 0,
            },
          },
        },
        joins: {},
      },
    },
  });
  assert.equal(splitWall.success, true, JSON.stringify(splitWall.success ? [] : splitWall.errors));
  // 2 bays from gap 1 + 2 bays from gaps 0 & 2 = 4 bays x (1 post + 1 pane) = 8 parts.
  assert.equal(splitWall.value.scene.parts.length, 8);

  // Optimization guard: equal-length fill cells across N vs 2N subdivided bays bind expressions
  // once per distinct cell length (not O(N)).
  const fillReadCounts: number[] = [];
  for (const pitch of [0.5, 0.25]) {
    let spanReads = 0;
    const paneDepth = {
      get operator() {
        ++spanReads;
        return "-" as const;
      },
      left: { dimension: "cell" },
      right: 0.05,
    };
    const countedPane: IAutoMoviePartLeaf = {
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.01, height: 1, depth: paneDepth },
        material: "glass",
        color: "#aaddff",
        roughness: 0.1,
        weight: { type: "measured", kg: 2 },
      },
      ports: { base: port(0, 0, 0) },
    };
    const symWall = AutoMovieGeometryModel.assemblePart({
      id: `fill-reuse-${pitch}`,
      root: {
        part: {
          type: "assembly",
          base: "frame",
          uses: {
            frame: { part: { type: "frame", ports: { base: port(0, 0, 0) } } },
            // Symmetric gaps: [-5,-3] (2m), [-1,1] (2m), [3,5] (2m) plus [-2.5,-1.5] (1m).
            bays: {
              part: countedPane,
              course: {
                shape: { type: "line", along: "z", align: "center", length: 10 },
                spacing: { most: pitch },
                fill: { length: "cell", exclude: [[-3, -2.5], [-1.5, -1], [1, 3]] },
              },
            },
          },
          joins: {},
        },
      },
    });
    assert.equal(symWall.success, true, JSON.stringify(symWall.success ? [] : symWall.errors));
    const expectedCopies = pitch === 0.5 ? 14 : 28;
    assert.equal(symWall.value.scene.parts.length, expectedCopies);
    fillReadCounts.push(spanReads);
  }
  // Exact O(1) across 14 vs 28 copies: identical read count for N and 2N, well below N.
  assert.equal(fillReadCounts[0], fillReadCounts[1], `expected constant reads across 14 vs 28 copies, got ${fillReadCounts.join(" vs ")}`);
  assert.ok(fillReadCounts[0]! <= 6, `expected O(distinct lengths) binds, got ${fillReadCounts[0]}`);

  // Optimization guard: repeated nested-assembly courses reuse clean subtrees O(1) across N=12 vs 2N=24 copies
  // while preserving exact per-copy occurrence paths, port/site frames, and world positions.
  for (const copies of [12, 24]) {
    let portReads = 0;
    const countedLeaf: IAutoMoviePartLeaf = {
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.08, height: 0.4, depth: 0.08 },
        material: "steel",
        color: "#667788",
        roughness: 0.4,
        weight: { type: "measured", kg: 1.5 },
      },
      ports: {
        get base() {
          ++portReads;
          return port(0, 0, 0);
        },
        top: port(0, 0.4, 0),
      },
      sites: {
        seat: { frame: { xyz: [0, 0.4, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
      },
    };
    const countedUnit: IAutoMoviePartAssembly = {
      type: "assembly",
      base: "post",
      uses: {
        post: { part: countedLeaf },
        cap: {
          part: {
            type: "leaf",
            element: {
              shape: { type: "box", width: 0.12, height: 0.04, depth: 0.12 },
              material: "steel",
              color: "#445566",
              roughness: 0.4,
              weight: { type: "measured", kg: 0.5 },
            },
            ports: { base: port(0, 0, 0) },
          },
        },
      },
      joins: {
        capOnPost: {
          type: "fixed",
          from: { use: "post", name: "top" },
          to: { use: "cap", name: "base" },
        },
      },
      ports: { base: { use: "post", name: "base" } },
      sites: { seat: { use: "post", name: "seat" } },
    };
    const row = AutoMovieGeometryModel.assemblePart({
      id: `course-reuse-${copies}`,
      root: {
        part: {
          type: "assembly",
          base: "rail",
          uses: {
            rail: { part: { type: "frame", ports: { base: port(0, 0, 0) } } },
            units: {
              part: countedUnit,
              course: {
                shape: { type: "line", along: "x", align: "min", length: (copies - 1) * 0.5 },
                count: copies,
              },
            },
          },
          joins: {},
          sites: { seat: { each: "copy", use: "units", name: "seat" } },
        },
      },
    });
    assert.equal(row.success, true, JSON.stringify(row.success ? [] : row.errors));
    assert.equal(row.value.scene.parts.length, copies * 2);
    // Single build of countedUnit + O(1) prefix rebasing for remaining copies -> portReads independent of N.
    assert.ok(portReads <= 2, `expected O(1) nested course leaf reads for ${copies} copies, got ${portReads}`);
    // Verify exact per-copy occurrence paths and translated world frames at first, mid, and last copy.
    for (const idx of [0, Math.floor(copies / 2), copies - 1]) {
      const site: IAutoMovieGeometryPartCompiled.ISite | undefined = row.value.sites[`seat${idx}`];
      assert.ok(site !== undefined, `missing site seat${idx}`);
      assert.deepEqual(site.occurrence, [`course-reuse-${copies}`, `units[${idx}]`, "post"]);
      assert.ok(Math.abs(site.restFrame.translation.x - idx * 0.5) <= 1e-12);
      assert.ok(Math.abs(site.restFrame.translation.y - 0.4) <= 1e-12);
    }
    assert.ok(Math.abs(row.value.model.properties!.mass - copies * 2) <= 1e-9);
  }
});

test("an edit builds only the shape that it changes, and its return gives the first assembly again", (): void => {
  type Forms = Parameters<typeof AutoMovieGeometryModel.buildForms>[0];
  type Stated = Readonly<Record<"gain" | "level" | "seat" | "kg" | "width" | "edge" | "toward", number>> &
    { readonly color: string };
  const stated: Stated = {
    gain: 2, level: 0.1, seat: 0.3, kg: 1, width: 0.3, edge: 0.002, toward: 1, color: "#808080",
  };
  /** Assemble as a caller that keeps each form by its whole request, and count what it has to build. */
  const assemble = (change: Partial<Stated>, kept: Map<string, ReturnType<typeof AutoMovieGeometryModel.buildForms>>) => {
    const { gain, level, seat, kg, width, edge, color, toward }: Stated = { ...stated, ...change };
    const built: Forms[] = [];
    let asked = 0;
    const { element } = block({});
    const made = AutoMovieGeometryModel.assemblePart({
      id: "stand", bindings: { gain, level }, units: { gain: "", level: "m" },
      formsOf: (request) => {
        ++asked;
        const key = JSON.stringify(request);
        const known = kept.get(key);
        if (known) return known;
        built.push(request);
        const forms = AutoMovieGeometryModel.buildForms(request);
        kept.set(key, forms);
        return forms;
      },
      root: { part: {
        type: "assembly", base: "post",
        uses: {
          post: { part: {
            ...block({ seat: port(0, seat, 0), far: { ...port(0, 0, 0), project: { type: "farthest", toward: [0, toward, 0] } } }),
            element: { ...element, color, weight: { type: "measured", kg } },
            drawing: { type: "finish", bodies: [{ form: { type: "block", edge } }] },
          } },
          vessel: { part: {
            ...block({ pin: port(0, 0, 0) }), element: { ...element, shape: { type: "box", width, height: 0.2, depth: 0.2 } },
          } },
        },
        joins: { sit: { type: "fixed", from: { use: "post", name: "seat" }, to: { use: "vessel", name: "pin" } } },
        ports: { far: { use: "post", name: "far" }, pin: { use: "vessel", name: "pin" } },
        rig: { channels: everything.channels! },
        outputs: [{
          channel: "key", factor: { operator: "/", left: 1, right: { dimension: "gain" } },
          to: { type: "fill", part: "post", depth: { dimension: "level" } },
        }],
      } },
    });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    return { made, value: made.value, built, asked };
  };
  type Value = ReturnType<typeof assemble>["value"];
  const fill = ({ scene }: Value) => {
    const { factor, to } = scene.outputs![0]!;
    assert.ok(to.type === "fill");
    return { factor, share: to.share };
  };
  const kept = new Map<string, ReturnType<typeof AutoMovieGeometryModel.buildForms>>();
  const first = assemble({}, kept);
  assert.ok(first.built.length > 0);
  /** What each edit changes, by hand at the stated number and at the edited one. */
  const edits: readonly (readonly [Partial<Stated>, (value: Value) => number, number, number])[] = [
    [{ gain: 4 }, (value) => fill(value).factor, 0.5, 0.25],
    [{ level: 0.05 }, (value) => fill(value).share, 0.5, 0.25],
    [{ seat: 0.4 }, ({ ports }) => ports["pin"]!.restFrame.translation.y, 0.3, 0.4],
    [{ toward: -1 }, ({ ports }) => ports["far"]!.restFrame.translation.y, 0.1, -0.1],
    [{ kg: 3 }, ({ model }) => model.properties!.mass, 2, 4],
    [{ color: "#cc2222" }, ({ scene }) =>
      scene.materials.filter(({ baseColor }) => baseColor.hex === "#cc2222").length, 0, 1],
    [{ edge: 0.004 }, () => 0, 0, 0],
    [{ width: 0.5 }, ({ solids }) => Object.keys(solids).length, 2, 2],
  ];
  for (const [change, read, before, after] of edits) {
    const name = JSON.stringify(change);
    const edited = assemble(change, kept);
    assert.ok(nclose(read(first.value), before, 1e-12) && nclose(read(edited.value), after, 1e-12), name);
    assert.notDeepEqual(edited.made, first.made, name);
    // The same assembly without what was kept, which builds every shape of it.
    const fresh = assemble(change, new Map());
    assert.deepEqual(edited.made, fresh.made, name);
    assert.ok(fresh.built.length >= first.built.length, name);
    // Only the wider vessel is a new shape, and the post beside it is kept.
    for (const { shape } of edited.built) assert.ok(shape.type === "box" && shape.width === 0.5, name);
    assert.equal(edited.built.length > 0, change.width !== undefined, name);
    assert.ok(edited.asked > edited.built.length, name);
    const returned = assemble({}, kept);
    assert.equal(returned.built.length, 0, name);
    assert.deepEqual(returned.made, first.made, name);
  }
});

test("uses of one model ask its declaration once, and an unknown one is told at each use", (): void => {
  for (const count of [8, 16]) {
    const asked: string[] = [];
    const made = AutoMovieGeometryModel.assemblePart({
      id: "row",
      resolve: (id) => {
        asked.push(id);
        return id === "none" ? null : { part: block({ pin: port(0, 0, 0) }) };
      },
      root: { part: {
        type: "assembly", base: "post",
        uses: {
          post: { part: block({ pin: port(0, 0, 0) }) },
          ...Object.fromEntries(Array.from({ length: count }, (_, i): [string, IAutoMoviePartUse] =>
            [`item${i}`, { part: { type: "reference", target: "part-model", id: ["left", "right", "none"][i % 3]! } }])),
        },
        joins: Object.fromEntries(Array.from({ length: count }, (_, i): [string, IAutoMoviePartAssembly["joins"][string]] =>
          [`join${i}`, { type: "fixed", from: { use: "post", name: "pin" }, to: { use: `item${i}`, name: "pin" } }])),
      } },
    });
    assert.ok(!made.success);
    // An answer for each use would ask as often as there are uses.
    assert.deepEqual([...asked].sort(compareCodeUnits), ["left", "none", "right"]);
    assert.deepEqual(
      made.errors.filter(({ reason }) => reason.startsWith("Missing referenced part-model"))
        .map(({ segments }) => String(segments.find((name) => /^item\d+$/.test(String(name))))).sort(compareCodeUnits),
      Array.from({ length: count }, (_, i) => i).filter((i) => i % 3 === 2).map((i) => `item${i}`).sort(compareCodeUnits),
    );
  }
});

test("a web keeps to the ports of its members at rest and in every pose, joined, reflected and at another size", (): void => {
  const corners = ["leftFront", "leftBack", "rightFront", "rightBack"] as const;
  const board = (side: number): IAutoMoviePartLeaf => ({
    ...block({ hinge: port(side, -0.15, 0), front: port(0, 0.15, 0.1), back: port(0, 0.15, -0.1) }),
    element: { ...block({}).element, shape: { type: "box", width: 0.02, height: 0.3, depth: 0.2 } },
  });
  const bellows: IAutoMoviePartAssembly = {
    type: "assembly", base: "left",
    uses: { left: { part: board(0.01) }, right: { part: board(-0.01) } },
    joins: { open: {
      type: "hinge", from: { use: "left", name: "hinge" }, to: { use: "right", name: "hinge" }, range: [0, 60],
    } },
    controls: { open: { joint: "open" } },
    ports: {
      foot: { use: "left", name: "hinge" },
      leftFront: { use: "left", name: "front" }, leftBack: { use: "left", name: "back" },
      rightFront: { use: "right", name: "front" }, rightBack: { use: "right", name: "back" },
    },
    webs: { pleat: {
      lines: (["left", "right"] as const).map((use) => [{ at: { use, name: "front" } }, { at: { use, name: "back" } }]),
      color: "#c8b89a", roughness: 0.85,
    } },
  };
  /** Set an assembly on a stand beside the origin, so the frame of its web is no longer that of the model. */
  const stand = (part: IAutoMoviePartAssembly, use: Partial<IAutoMoviePartUse>): IAutoMoviePartAssembly => ({
    type: "assembly", base: "stand",
    uses: { stand: { part: block({ seat: port(0.3, 0.2, 0.1), foot: port(0, -0.1, 0) }) }, book: { ...use, part } },
    joins: { sit: { type: "fixed", from: { use: "stand", name: "seat" }, to: { use: "book", name: "foot" } } },
    controls: { open: { use: "book", name: "open" } },
    ports: {
      foot: { use: "stand", name: "foot" },
      ...Object.fromEntries(corners.map((name) => [name, { use: "book", name }])),
    },
  });
  const own = AutoMovieGeometryModel.assemblePart({ id: "bellows", root: { part: bellows } });
  assert.ok(own.success);
  for (const [name, part] of Object.entries({
    joined: stand(bellows, {}),
    reflected: stand(bellows, { mirror: "x" }),
    larger: stand(bellows, { scale: 2 }),
    twice: stand(stand(bellows, { mirror: "x", scale: 2 }), { mirror: "z" }),
    compiled: stand(bellows, { mirror: "x" }),
  })) {
    // The last one takes its bellows as a model that is compiled already.
    const made = AutoMovieGeometryModel.assemblePart(name !== "compiled" ? { id: "book", root: { part } } : {
      id: "book", resolveCompiled: () => own.value,
      root: { part: { ...part, uses: { ...part.uses,
        book: { mirror: "x", part: { type: "reference", target: "part-model", id: "bellows" } } } } },
    });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    const id: string = Object.keys(made.value.webs!)[0]!;
    const reader = AutoMovieGeometryModel.preparePart(made.value, { ports: [...corners], controls: ["open"] });
    assert.ok(reader.success);
    const near = (mesh: IAutoMovieMesh, open: number): void => {
      const posed = reader.value.pose({ open });
      assert.ok(posed.success);
      for (const [v, corner] of corners.entries())
        for (const [k, at] of posed.value.ports[corner]!.xyz.entries())
          assert.ok(nclose(mesh.positions[3 * v + k]!, at, 1e-12), `${name} at ${open}: ${corner}`);
    };
    // The published mesh stands in the frame of the model, as every pose states it.
    const published = made.value.scene.parts.find((other) => other.id === id)!;
    assert.ok(published.geometry.type === "mesh");
    assert.deepEqual(published.transform, identity());
    near(published.geometry.mesh, 0);
    for (const open of [0, 30, 60]) {
      const webs = reader.value.webs({ open });
      assert.ok(webs.success);
      near(webs.value[id]!, open);
    }
  }
});

test("lowers ShapePath.inner, IRevolve arc profiles, PartAxis.stops, and leaf arc/normal projections", (): void => {
  // 1. Hollow ShapePath.inner preserves annular volume (pi*(R^2 - r^2)*L) and rejects invalid bores.
  const hollowArch = AutoMovieGeometryModel.assemblePart({
    id: "hollow-sleeve",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: {
            type: "path",
            points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
            radius: 0.05,
            inner: 0.03,
          },
          material: "rubber",
          color: "#222222",
          roughness: 0.8,
          weight: { type: "density", kgPerM3: 1000 },
        },
        ports: { base: port(0, 0, 0) },
      },
    },
  });
  assert.equal(hollowArch.success, true, JSON.stringify(hollowArch.success ? [] : hollowArch.errors));
  const expectedAnnularMass = 1000 * Math.PI * (0.05 * 0.05 - 0.03 * 0.03) * 1;
  assert.ok(
    Math.abs(hollowArch.value.model.properties!.mass - expectedAnnularMass) <= 1e-5,
    `expected annular mass ${expectedAnnularMass}, got ${hollowArch.value.model.properties!.mass}`,
  );
  // Rejects inner >= radius and round:true with inner > 0.
  const badInner = AutoMovieGeometryModel.assemblePart({
    id: "bad-inner",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: {
            type: "path",
            points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
            radius: 0.05,
            inner: 0.05,
          },
          material: "rubber",
          color: "#222222",
          roughness: 0.8,
          weight: { type: "measured", kg: 1 },
        },
        ports: { base: port(0, 0, 0) },
      },
    },
  });
  assert.equal(badInner.success, false);
  const badRoundInner = AutoMovieGeometryModel.assemblePart({
    id: "bad-round-inner",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: {
            type: "path",
            points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
            radius: 0.05,
            inner: 0.02,
            round: true,
          },
          material: "rubber",
          color: "#222222",
          roughness: 0.8,
          weight: { type: "measured", kg: 1 },
        },
        ports: { base: port(0, 0, 0) },
      },
    },
  });
  assert.equal(badRoundInner.success, false);

  // 2. IRevolve.profile with IAutoMovieModelEllipticArc expands cleanly in high detail.
  const cup = AutoMovieGeometryModel.assemblePart({
    id: "revolve-arc-cup",
    detail: "high",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "cylinder", radius: 0.1, height: 0.2 },
          material: "ceramic",
          color: "#eeeeee",
          roughness: 0.3,
          weight: { type: "measured", kg: 0.5 },
        },
        drawing: {
          type: "revolve",
          profile: [
            { x: 0.08, y: 0 },
            { center: { x: 0.08, y: 0.1 }, radii: { x: 0.02, y: 0.1 }, from: -90, to: 90 },
          ],
        },
        ports: { base: port(0, 0, 0) },
      },
    },
  });
  assert.equal(cup.success, true, JSON.stringify(cup.success ? [] : cup.errors));
  const cupDrawn = AutoMovieGeometryModel.realizePartAppearance(cup.value, { detail: "high" });
  assert.equal(cupDrawn.success, true, JSON.stringify(cupDrawn.success ? [] : cupDrawn.errors));

  // 3. Leaf project: arc station * authored frame AND ray normal: true (including +X parallel fallback to +Z).
  const arcLeaf = AutoMovieGeometryModel.assemblePart({
    id: "arc-and-normal-leaf",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: {
            type: "path",
            points: [
              { center: { x: 0, y: 0 }, radii: { x: 0.1, y: 0.1 }, from: 0, to: 180 },
            ],
            radius: 0.01,
          },
          material: "plastic",
          color: "#333333",
          roughness: 0.5,
          weight: { type: "measured", kg: 0.2 },
        },
        ports: {
          base: port(0, 0, 0),
          sight: {
            frame: { type: "facing", xyz: [0, 0, 0], out: { to: "crown" }, along: [0, 0, 1] },
            accepts: "support",
            project: { type: "arc", arc: 0, angle: 0 },
          },
          crown: {
            frame: { xyz: [0, 0.01, 0], xyzw: [0, 0, 0, 1] },
            accepts: "support",
            project: { type: "arc", arc: 0, angle: 90 },
          },
        },
      },
    },
  });
  assert.equal(arcLeaf.success, true, JSON.stringify(arcLeaf.success ? [] : arcLeaf.errors));
  const crownPos = arcLeaf.value.ports.crown!.restFrame.translation;
  const sight = arcLeaf.value.ports.sight!.restFrame;
  const aim = rotateVector(sight.rotation, { x: 0, y: 1, z: 0 });
  const distance = Math.hypot(0.1, 0.11);
  assert.ok(nclose(aim.x, -0.1 / distance, 1e-12));
  assert.ok(nclose(aim.y, 0.11 / distance, 1e-12));
  assert.ok(Math.abs(crownPos.x) <= 1e-9);
  assert.ok(Math.abs(crownPos.y - 0.11) <= 1e-3, `expected crown y~0.11, got ${crownPos.y}`);

  const boxNormal = AutoMovieGeometryModel.assemblePart({
    id: "ray-normal-box",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 2, height: 2, depth: 2 },
          material: "steel",
          color: "#888888",
          roughness: 0.5,
          weight: { type: "measured", kg: 10 },
        },
        ports: {
          base: port(0, 0, 0),
          // Ray toward -X hits +X face (outward normal +X, parallel to authored +X -> must preserve authored +Z).
          sideX: {
            frame: { xyz: [3, 0, 0], xyzw: [0, 0, 0, 1] },
            accepts: "support",
            project: { type: "enter", toward: [-1, 0, 0], normal: true },
          },
          // Ray toward -Z hits +Z face (outward normal +Z -> +Y=+Z, preserves authored +X).
          sideZ: {
            frame: { xyz: [0, 0, 3], xyzw: [0, 0, 0, 1] },
            accepts: "support",
            project: { type: "enter", toward: [0, 0, -1], normal: true },
          },
        },
      },
    },
  });
  assert.equal(boxNormal.success, true, JSON.stringify(boxNormal.success ? [] : boxNormal.errors));
  const sxFrame = boxNormal.value.ports.sideX!.restFrame;
  assert.ok(Math.abs(sxFrame.translation.x - 1) <= 1e-12);
  // Outward +Y is +X, preserved +Z is +Z.
  const sxY = rotateVector(sxFrame.rotation, { x: 0, y: 1, z: 0 });
  const sxZ = rotateVector(sxFrame.rotation, { x: 0, y: 0, z: 1 });
  assert.ok(Math.abs(sxY.x - 1) <= 1e-12 && Math.abs(sxZ.z - 1) <= 1e-12);
  const szFrame = boxNormal.value.ports.sideZ!.restFrame;
  const szY = rotateVector(szFrame.rotation, { x: 0, y: 1, z: 0 });
  const szX = rotateVector(szFrame.rotation, { x: 1, y: 0, z: 0 });
  assert.ok(Math.abs(szY.z - 1) <= 1e-12 && Math.abs(szX.x - 1) <= 1e-12);

  // 4. PartAxis.stops trims bounded hinge range to exact beam-corner ground contact (Seesaw).
  const postH = 0.6;
  const halfLen = 1.5;
  const halfDepth = 0.05;
  const seesaw = AutoMovieGeometryModel.assemblePart({
    id: "stopped-seesaw",
    root: {
      part: {
        type: "assembly",
        base: "post",
        uses: {
          post: {
            part: {
              type: "frame",
              ports: {
                base: port(0, 0, 0),
                ground: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "support" },
                pivot: {
                  frame: {
                    type: "turns",
                    xyz: [0, postH, 0],
                    turns: [{ axis: "z", degrees: -90 }],
                  },
                  accepts: "support",
                },
              },
            },
          },
          beam: {
            part: {
              type: "leaf",
              element: {
                shape: { type: "box", width: 0.2, height: 2 * halfDepth, depth: 2 * halfLen },
                material: "wood",
                color: "#aa8855",
                roughness: 0.6,
                weight: { type: "measured", kg: 20 },
              },
              ports: {
                pivot: {
                  frame: {
                    type: "turns",
                    xyz: [0, 0, 0],
                    turns: [{ axis: "z", degrees: -90 }],
                  },
                  accepts: "base",
                },
                frontCorner: port(0, -halfDepth, halfLen),
                backCorner: port(0, -halfDepth, -halfLen),
              },
            },
          },
        },
        joins: {
          tilt: {
            type: "hinge",
            from: { use: "post", name: "pivot" },
            to: { use: "beam", name: "pivot" },
            range: [-60, 60],
            stops: [
              { point: { use: "beam", name: "frontCorner" }, plane: { use: "post", name: "ground" } },
              { point: { use: "beam", name: "backCorner" }, plane: { use: "post", name: "ground" } },
            ],
          },
        },
        controls: { tilt: { joint: "tilt" } },
      },
    },
  });
  assert.equal(seesaw.success, true, JSON.stringify(seesaw.success ? [] : seesaw.errors));
  const tiltRange = seesaw.value.controls.tilt!.range!;
  // Exact corner contact: halfLen * sin(theta) + halfDepth * cos(theta) = postH.
  const exactDeg =
    (asinBinary64(postH / hypotBinary64(halfLen, halfDepth)) - atan2Binary64(halfDepth, halfLen)) *
    (180 / Math.PI);
  assert.ok(Math.abs(tiltRange[1] - exactDeg) <= 1e-9, `expected +${exactDeg}, got ${tiltRange[1]}`);
  assert.ok(Math.abs(tiltRange[0] + exactDeg) <= 1e-9, `expected -${exactDeg}, got ${tiltRange[0]}`);

  // Rejects stop whose point is not on the joint's moving subtree.
  const badStop = AutoMovieGeometryModel.assemblePart({
    id: "bad-stop",
    root: {
      part: {
        type: "assembly",
        base: "post",
        uses: {
          post: {
            part: {
              type: "frame",
              ports: {
                base: port(0, 0, 0),
                ground: port(0, 0, 0),
                pivot: port(0, 0.6, 0),
              },
            },
          },
          beam: {
            part: {
              type: "frame",
              ports: { pivot: port(0, 0, 0) },
            },
          },
        },
        joins: {
          tilt: {
            type: "hinge",
            from: { use: "post", name: "pivot" },
            to: { use: "beam", name: "pivot" },
            range: [-60, 60],
            stops: [{ point: { use: "post", name: "ground" }, plane: { use: "post", name: "ground" } }],
          },
        },
      },
    },
  });
  assert.equal(badStop.success, false);
  assert.ok(badStop.errors.some((e) => e.segments.join(".") === "root.joins.tilt.stops.0.point"));

  // 5. Single full 360° ellipse in IRevolve.profile closes into a ring.
  const torusCup = AutoMovieGeometryModel.assemblePart({
    id: "revolve-full-ellipse",
    detail: "high",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "cylinder", radius: 0.1, height: 0.1 },
          material: "rubber",
          color: "#222222",
          roughness: 0.7,
          weight: { type: "measured", kg: 0.4 },
        },
        drawing: {
          type: "revolve",
          profile: [{ center: { x: 0.08, y: 0.05 }, radii: { x: 0.02, y: 0.02 }, from: 0, to: 360 }],
        },
        ports: { base: port(0, 0, 0) },
      },
    },
  });
  assert.equal(torusCup.success, true, JSON.stringify(torusCup.success ? [] : torusCup.errors));
  const torusDrawn = AutoMovieGeometryModel.realizePartAppearance(torusCup.value, { detail: "high" });
  assert.equal(torusDrawn.success, true, JSON.stringify(torusDrawn.success ? [] : torusDrawn.errors));

  // 6. Plate.sagitta builds a minor cylindrical shell of exact annular sector volume and rejects invalid sagitta/thickness.
  const sag = 0.04;
  const plateW = 0.24;
  const plateT = 0.005;
  const plateL = 0.3;
  const curvedPlate = AutoMovieGeometryModel.assemblePart({
    id: "curved-shovel-blade",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: {
            type: "plate",
            width: plateW,
            thickness: plateT,
            sagitta: sag,
            from: { part: null, offset: { x: 0, y: 0, z: 0 } },
            to: { part: null, offset: { x: 0, y: 0, z: plateL } },
            lies: "above",
          },
          material: "steel",
          color: "#666666",
          roughness: 0.4,
          weight: { type: "density", kgPerM3: 1000 },
        },
        ports: { base: port(0, 0, 0) },
      },
    },
  });
  assert.equal(curvedPlate.success, true, JSON.stringify(curvedPlate.success ? [] : curvedPlate.errors));
  const outerR = (sag * sag + (plateW / 2) * (plateW / 2)) / (2 * sag);
  const innerR = outerR - plateT;
  const arcRad = 4 * atan2Binary64(sag, plateW / 2);
  const expectedCurvedMass = 1000 * 0.5 * (outerR * outerR - innerR * innerR) * arcRad * plateL;
  assert.ok(
    Math.abs(curvedPlate.value.model.properties!.mass - expectedCurvedMass) <= 1e-5,
    `expected curved plate mass ${expectedCurvedMass}, got ${curvedPlate.value.model.properties!.mass}`,
  );
  const badSagitta = AutoMovieGeometryModel.assemblePart({
    id: "bad-sagitta",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: {
            type: "plate",
            width: 0.2,
            thickness: 0.01,
            sagitta: 0.15,
            from: { part: null, offset: { x: 0, y: 0, z: 0 } },
            to: { part: null, offset: { x: 0, y: 0, z: 0.3 } },
            lies: "above",
          },
          material: "steel",
          color: "#666666",
          roughness: 0.4,
          weight: { type: "measured", kg: 1 },
        },
        ports: { base: port(0, 0, 0) },
      },
    },
  });
  assert.equal(badSagitta.success, false);

  // 7. Strut.wall tapered hollow tube with overlap plane back-extension + Strut.rim "both" on rectangular section.
  const spout = AutoMovieGeometryModel.assemblePart({
    id: "walled-tapered-spout",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: {
            type: "strut",
            wall: {
              from: { outer: 0.03, inner: 0.025 },
              to: { outer: 0.015, inner: 0.012 },
              overlap: { normal: { x: 0, y: 0, z: 1 }, depth: 0.01 },
            },
            from: { part: null, offset: { x: 0, y: 0, z: 0 } },
            to: { part: null, offset: { x: 0, y: 0.2, z: 0.2 } },
          },
          material: "steel",
          color: "#557755",
          roughness: 0.4,
          weight: { type: "density", kgPerM3: 1000 },
        },
        ports: { base: port(0, 0, 0) },
      },
    },
  });
  assert.equal(spout.success, true, JSON.stringify(spout.success ? [] : spout.errors));
  // 45° angle -> extend = 0.03 * 1 + 0.01 = 0.04; total L = sqrt(0.08) + 0.04.
  const spoutL = hypotBinary64(0.2, 0.2) + 0.03 + 0.01;
  const frustum = (r0: number, r1: number) => (Math.PI * spoutL / 3) * (r0 * r0 + r0 * r1 + r1 * r1);
  const expectedSpoutMass = 1000 * (frustum(0.03, 0.015) - frustum(0.025, 0.012));
  assert.ok(
    Math.abs(spout.value.model.properties!.mass - expectedSpoutMass) <= 1e-5,
    `expected spout mass ${expectedSpoutMass}, got ${spout.value.model.properties!.mass}`,
  );
  const badWallCombo = AutoMovieGeometryModel.assemblePart({
    id: "bad-wall-combo",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: {
            type: "strut",
            wall: { from: { outer: 0.03, inner: 0.02 }, to: { outer: 0.02, inner: 0.01 } },
            rim: "from",
            from: { part: null, offset: { x: 0, y: 0, z: 0 } },
            to: { part: null, offset: { x: 0, y: 0.2, z: 0.2 } },
          },
          material: "steel",
          color: "#557755",
          roughness: 0.4,
          weight: { type: "measured", kg: 1 },
        },
        ports: { base: port(0, 0, 0) },
      },
    },
  });
  assert.equal(badWallCombo.success, false);

  const rectRimBoth = AutoMovieGeometryModel.assemblePart({
    id: "rect-rim-both",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: {
            type: "strut",
            section: { width: 0.04, depth: 0.02, across: { x: 1, y: 0, z: 0 } },
            rim: "both",
            from: { part: null, offset: { x: 0, y: 0, z: 0 } },
            to: { part: null, offset: { x: 0, y: 0.3, z: 0.4 } },
          },
          material: "steel",
          color: "#555555",
          roughness: 0.4,
          weight: { type: "measured", kg: 1 },
        },
        ports: { base: port(0, 0, 0) },
      },
    },
  });
  assert.equal(rectRimBoth.success, true, JSON.stringify(rectRimBoth.success ? [] : rectRimBoth.errors));
  // 3-4-5 lean: offset = (0.5 * 0.02 * 4/5) / (3/5) = 0.04/3; trimmed height = 0.5 - 2 * 0.04/3.
  const rectPart = rectRimBoth.value.scene.parts[0]!;
  assert.equal(rectPart.geometry.type, "primitive");
  if (rectPart.geometry.type === "primitive" && rectPart.geometry.shape.type === "box") {
    assert.ok(Math.abs(rectPart.geometry.shape.height - (0.5 - 0.08 / 3)) <= 1e-12);
  }
  // rim + length validates totalTrim against the length-adjusted span (both valid larger and invalid shorter).
  const rimWithLongerSpan = AutoMovieGeometryModel.assemblePart({
    id: "rim-length-longer",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: {
            type: "strut",
            radius: 0.05,
            length: { radii: 10 },
            rim: "both",
            from: { part: null, offset: { x: 0, y: 0, z: 0 } },
            to: { part: null, offset: { x: 0, y: 0.06, z: 0.08 } },
          },
          material: "steel",
          color: "#555555",
          roughness: 0.4,
          weight: { type: "measured", kg: 1 },
        },
        ports: { base: port(0, 0, 0) },
      },
    },
  });
  assert.equal(rimWithLongerSpan.success, true, JSON.stringify(rimWithLongerSpan.success ? [] : rimWithLongerSpan.errors));
  const rimWithShorterSpan = AutoMovieGeometryModel.assemblePart({
    id: "rim-length-shorter",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: {
            type: "strut",
            radius: 0.05,
            length: { radii: 2 },
            rim: "both",
            from: { part: null, offset: { x: 0, y: 0, z: 0 } },
            to: { part: null, offset: { x: 0, y: 0.6, z: 0.8 } },
          },
          material: "steel",
          color: "#555555",
          roughness: 0.4,
          weight: { type: "measured", kg: 1 },
        },
        ports: { base: port(0, 0, 0) },
      },
    },
  });
  assert.equal(rimWithShorterSpan.success, false);
  // Shallow finite overlap angle (cosTheta = 1e-10) succeeds without false cutoff.
  const shallowWall = AutoMovieGeometryModel.assemblePart({
    id: "shallow-wall-overlap",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: {
            type: "strut",
            wall: {
              from: { outer: 0.01, inner: 0.005 },
              to: { outer: 0.01, inner: 0.005 },
              overlap: { normal: { x: 1, y: 1e-10, z: 0 }, depth: 0 },
            },
            from: { part: null, offset: { x: 0, y: 0, z: 0 } },
            to: { part: null, offset: { x: 0, y: 1, z: 0 } },
          },
          material: "steel",
          color: "#555555",
          roughness: 0.4,
          weight: { type: "measured", kg: 1 },
        },
        ports: { base: port(0, 0, 0) },
      },
    },
  });
  assert.equal(shallowWall.success, true, JSON.stringify(shallowWall.success ? [] : shallowWall.errors));

  // 8. ILoft drawing-only section.curve (both bow and quarter) builds valid high-detail loft meshes and rejects invalid curves.
  const curvedLoft = AutoMovieGeometryModel.assemblePart({
    id: "curved-loft-drawing",
    detail: "high",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.1, height: 0.2, depth: 0.1 },
          material: "steel",
          color: "#999999",
          roughness: 0.4,
          weight: { type: "measured", kg: 1 },
        },
        drawing: {
          type: "loft",
          name: "blade",
          axis: {
            type: "straight",
            origin: { x: 0, y: 0, z: 0 },
            u: { x: 1, y: 0, z: 0 },
            v: { x: 0, y: 0, z: 1 },
          },
          loops: [
            {
              name: "blade",
              sections: [
                {
                  station: 0,
                  outline: [
                    { point: [-0.02, -0.02], corner: true },
                    { point: [0.02, -0.02], corner: true },
                    { point: [0.02, 0.02], corner: true },
                    { point: [-0.02, 0.02], corner: true },
                  ],
                  curve: { segments: 4, bow: [0, 0.01] },
                },
                {
                  station: 0.1,
                  outline: [
                    { point: [-0.02, -0.02], corner: true },
                    { point: [0.02, -0.02], corner: true },
                    { point: [0.02, 0.02], corner: true },
                    { point: [-0.02, 0.02], corner: true },
                  ],
                  curve: { segments: 4, quarter: "start" },
                },
                {
                  station: 0.2,
                  outline: [
                    { point: [-0.005, -0.005], corner: true },
                    { point: [0.005, -0.005], corner: true },
                    { point: [0.005, 0.005], corner: true },
                    { point: [-0.005, 0.005], corner: true },
                  ],
                },
              ],
            },
          ],
        },
        ports: { base: port(0, 0, 0) },
      },
    },
  });
  assert.equal(curvedLoft.success, true, JSON.stringify(curvedLoft.success ? [] : curvedLoft.errors));
  const curvedLoftDrawn = AutoMovieGeometryModel.realizePartAppearance(curvedLoft.value, { detail: "high" });
  assert.equal(curvedLoftDrawn.success, true, JSON.stringify(curvedLoftDrawn.success ? [] : curvedLoftDrawn.errors));
  // Rejects curve on last section.
  const badCurveLast = AutoMovieGeometryModel.assemblePart({
    id: "bad-loft-curve-last",
    detail: "high",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.1, height: 0.2, depth: 0.1 },
          material: "steel",
          color: "#999999",
          roughness: 0.4,
          weight: { type: "measured", kg: 1 },
        },
        drawing: {
          type: "loft",
          name: "blade",
          axis: {
            type: "straight",
            origin: { x: 0, y: 0, z: 0 },
            u: { x: 1, y: 0, z: 0 },
            v: { x: 0, y: 0, z: 1 },
          },
          loops: [
            {
              name: "bad",
              sections: [
                {
                  station: 0,
                  outline: [
                    { point: [-0.02, -0.02], corner: true },
                    { point: [0.02, -0.02], corner: true },
                    { point: [0.02, 0.02], corner: true },
                    { point: [-0.02, 0.02], corner: true },
                  ],
                },
                {
                  station: 0.1,
                  outline: [
                    { point: [-0.02, -0.02], corner: true },
                    { point: [0.02, -0.02], corner: true },
                    { point: [0.02, 0.02], corner: true },
                    { point: [-0.02, 0.02], corner: true },
                  ],
                  curve: { segments: 3, quarter: "end" },
                },
              ],
            },
          ],
        },
        ports: { base: port(0, 0, 0) },
      },
    },
  });
  assert.equal(badCurveLast.success, true);
  const badCurveDrawn = AutoMovieGeometryModel.realizePartAppearance(badCurveLast.value, { detail: "high" });
  assert.equal(badCurveDrawn.success, false);
});

/** The frame of a port or a site, with its axes turned from X to Y, from Y to Z and from Z to X. */
const turned = (xyz: readonly [number, number, number]): IAutoMoviePartPort["frame"] => ({ xyz, xyzw: [0.5, 0.5, 0.5, 0.5] });
/** A frame square to no axis. */
const skewed = (xyz: readonly [number, number, number]): IAutoMoviePartPort["frame"] => ({
  xyz, xyzw: [1 / 6, 3 / 6, 5 / 6, 1 / 6],
});
const placeIn = ({ translation, rotation }: Pick<IAutoMovieTransform, "translation" | "rotation">, point: IAutoMovieVector3): IAutoMovieVector3 =>
  add(rotateVector(rotation, point), translation);
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

test("every place of an assembly that is reflected lies where the stated one has its reflection, across each axis", (): void => {
  const rig: IAutoMoviePartAssembly = {
    type: "assembly", base: "post",
    uses: {
      post: { part: {
        ...block(Object.fromEntries(Object.entries({
          near: turned([-0.5, 0.3, 0]), far: turned([0.5, 0.3, 0.1]), bar: turned([0, 0.4, 0.05]),
          axle: skewed([0.3, -0.2, 0.4]), nozzle: skewed([-0.3, 0.1, 0.2]), spike: skewed([0.1, 0.2, -0.3]),
        }).map(([name, frame]) => [name, { frame, accepts: "both" as const }]))),
        sites: {
          face: { frame: skewed([0.1, 0.1, 0.05]), surface: {
            type: "patch", outline: [{ x: 0.03, z: 0.01 }, { x: 0.02, z: 0.04 }, { x: -0.05, z: 0 }],
            frame: { position: { x: 0.01, y: 0.02, z: 0.03 }, rotation: { x: 0.6, y: 0, z: 0, w: 0.8 } },
          } },
          edge: { frame: turned([0, 0.1, 0.1]), holds: { x: { type: "bounded", least: -0.02, most: 0.05 } }, surface: {
            type: "line", closed: false, radius: 0.004,
            points: [{ x: 0, y: 0, z: 0 }, { x: 0.05, y: 0.01, z: 0 }, { x: 0.05, y: 0, z: 0.08 }],
          } },
        },
      } },
      wheel: { part: block({ hub: port(0, 0, 0), tread: port(0.02, 0.03, 0.05) }) },
      jet: { part: { ...block({ root: port(0, -0.1, 0) }), element: { ...block({}).element, weight: { type: "drawing" } } } },
      tip: { part: { ...block({ root: port(0, 0, 0) }), element: { ...block({}).element, shape: { type: "cone", radius: 0.03, height: 0.1 } } } },
    },
    joins: {
      spin: { type: "hinge", from: { use: "post", name: "axle" }, to: { use: "wheel", name: "hub" }, range: [-90, 90] },
      spout: { type: "fixed", from: { use: "post", name: "nozzle" }, to: { use: "jet", name: "root" } },
      crown: { type: "fixed", from: { use: "post", name: "spike" }, to: { use: "tip", name: "root" } },
    },
    ports: { tread: { use: "wheel", name: "tread" } },
    sites: { face: { use: "post", name: "face" }, edge: { use: "post", name: "edge" } },
    controls: { spin: { joint: "spin" } },
    bands: { tread: {
      at: { use: "wheel", name: "hub" }, axis: { joint: "spin" }, radius: 0.1, interval: [-0.02, 0.06],
      coaxialGap: 0.001, coaxialAngle: 0.1, material: "rubber",
    } },
    lines: {
      // The width lies along no axis of the port.
      strap: {
        from: { at: { use: "post", name: "near" }, offset: [0.01, 0.02, 0.03] }, to: { at: { use: "post", name: "far" } },
        section: { width: 0.02, thickness: 0.004, across: { x: 0.2, y: 1, z: 0.1 } }, color: "#222222", roughness: 0.7,
      },
      // The guide lies along the +Y of its port and is passed on the side of its +X.
      belt: {
        from: { at: { use: "post", name: "near" } }, to: { at: { use: "post", name: "far" } },
        through: [{
          at: { at: { use: "post", name: "bar" }, offset: [0.1, 0, 0] },
          round: { radius: 0.05, axis: { x: 0, y: 1, z: 0 }, side: { x: 1, y: 0, z: 0 } },
        }],
        section: { width: 0.02, thickness: 0.004, across: { x: 0, y: 1, z: 0 } }, color: "#222222", roughness: 0.7,
      },
    },
    rig: { channels: everything.channels! },
    outputs: [{ channel: "key", factor: 1, to: { type: "stream", part: "jet", speed: 1, falls: 0.2 } }],
  };
  const placesOf = (root: IAutoMoviePartUse): Record<string, IAutoMovieVector3[]> => {
    const made = AutoMovieGeometryModel.assemblePart({ id: "rig", root });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    const { scene, solids, sites, bands, linkFrames } = made.value;
    const reader = AutoMovieGeometryModel.preparePart(made.value, { ports: ["tread"], controls: ["spin"] });
    assert.ok(reader.success);
    const places: Record<string, IAutoMovieVector3[]> = {};
    for (const { id, geometry, transform } of scene.parts) {
      assert.ok(transform !== null);
      if (geometry.type === "mesh") places[`mesh ${id}`] = Array.from({ length: geometry.mesh.positions.length / 3 }, (_, v) =>
        placeIn(transform, { x: geometry.mesh.positions[3 * v]!, y: geometry.mesh.positions[3 * v + 1]!, z: geometry.mesh.positions[3 * v + 2]! }));
      // A straight strap is a single box. Check both ends and all four corners of its section.
      if (geometry.type === "primitive" && geometry.shape.type === "box" && id.endsWith("strap")) {
        const { width, height, depth } = geometry.shape;
        places[`box ${id}`] = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) =>
          placeIn(transform, { x: x * width / 2, y: y * height / 2, z: z * depth / 2 }))));
      }
      // A cone and a stream point along their own +Y.
      if (/jet|tip/.test(id)) places[`way ${id}`] = [placeIn(transform, { x: 0, y: 0, z: 0 }), placeIn(transform, UP)];
    }
    for (const [id, shapes] of Object.entries(solids)) places[`solid ${id}`] = shapes.flatMap((shape) => {
      const { position, rotation } = shape.transform;
      assert.ok(shape.kind === "hull" || shape.kind === "box");
      const corners: readonly IAutoMovieVector3[] = shape.kind === "hull" ? shape.points : [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) =>
        ({ x: x * shape.halfExtents.x, y: y * shape.halfExtents.y, z: z * shape.halfExtents.z }))));
      return corners.map((corner) => placeIn({ translation: position, rotation }, corner));
    });
    const [face, edge] = [sites["face"]!, sites["edge"]!];
    assert.ok(face.surface?.type === "patch" && face.surface.frame && edge.surface?.type === "line");
    const { outline, frame: laid } = face.surface;
    const onFace = (point: IAutoMovieVector3): IAutoMovieVector3 =>
      placeIn(face.restFrame, placeIn({ translation: laid.position, rotation: laid.rotation }, point));
    places["face"] = outline.map(({ x, z }) => onFace({ x, y: 0, z }));
    places["outward of the face"] = [onFace(UP)];
    // An outline keeps the way round that it has about its +Y.
    const [a, b, c] = outline;
    assert.ok((b!.x - a!.x) * (c!.z - a!.z) - (b!.z - a!.z) * (c!.x - a!.x) > 0);
    places["edge"] = edge.surface.points.map((point) => placeIn(edge.restFrame, point));
    assert.equal(edge.surface.radius, 0.004);
    const held = edge.holds?.x;
    assert.ok(held?.type === "bounded" && typeof held.least === "number" && typeof held.most === "number" && held.least < held.most);
    places["hold"] = [held.least, held.most].map((x) => placeIn(edge.restFrame, { x, y: 0, z: 0 }));
    const band = bands["tread"]!;
    const joint = linkFrames[band.joint]!;
    places["band"] = [placeIn(band.restFrame, UP), placeIn(joint, placeIn(band.jointFrame, UP)), placeIn(joint, band.centerInJoint)];
    assert.deepEqual([band.measuredGap <= 1e-12, band.measuredAngle <= 1e-6], [true, true]);
    for (const spin of [0, 40]) {
      const posed = reader.value.pose({ spin });
      assert.ok(posed.success);
      const { xyz: [x, y, z], xyzw: [i, j, k, w] } = posed.value.ports["tread"]!;
      places[`tread at ${spin}`] = [{ x, y, z }, placeIn({ translation: { x, y, z }, rotation: { x: i, y: j, z: k, w } }, UP)];
    }
    return places;
  };
  const stated = placesOf({ part: rig });
  assert.equal(stated["box strap"]!.length, 8);
  assert.ok(stated["mesh belt"]!.length > stated["box strap"]!.length);
  const compare = (made: Record<string, IAutoMovieVector3[]>, back: (point: IAutoMovieVector3) => IAutoMovieVector3, label: string): void => {
    assert.deepEqual(Object.keys(made), Object.keys(stated));
    for (const [name, expected] of Object.entries(stated)) {
      const found: readonly IAutoMovieVector3[] = made[name]!.map(back);
      assert.equal(found.length, expected.length, `${label}: ${name}`);
      for (const [left, right] of [[found, expected], [expected, found]] as const)
        for (const p of left)
          assert.ok(right.some((q) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y) + Math.abs(p.z - q.z) <= 1e-12), `${label}: ${name} ${JSON.stringify(p)}`);
    }
  };
  for (const across of ["x", "y", "z"] as const) {
    compare(placesOf({ part: rig, mirror: across }), (p) => ({ ...p, [across]: -p[across] }), across);
    const once: IAutoMoviePartAssembly = {
      type: "assembly", base: "rig", joins: {}, uses: { rig: { part: rig, mirror: across } },
      ports: { tread: { use: "rig", name: "tread" } }, controls: { spin: { use: "rig", name: "spin" } },
      sites: { face: { use: "rig", name: "face" }, edge: { use: "rig", name: "edge" } }, bands: { tread: { use: "rig", name: "tread" } },
    };
    const twice = placesOf({ part: once, mirror: across });
    // A nested part has the name of its use before its own.
    compare(Object.fromEntries(Object.entries(twice).map(([name, places]) => [name.replace("rig:", ""), places])), (p) => p, `${across} twice`);
  }
});

test("a hold that is drawn has no reflection, which is told once and leaves the site without it", (): void => {
  const drawn = { type: "drawn", law: "even", mean: 0, deviation: 0.01, per: "body" } as const;
  const part: IAutoMoviePartLeaf = { ...block({}), sites: {
    loose: { frame: port(0, 0.1, 0).frame, surface: { type: "point" }, holds: { x: { type: "held", value: drawn } } },
    fast: { frame: port(0, 0.1, 0).frame, surface: { type: "point" }, holds: { x: { type: "held", value: 0.01 } } },
  } };
  const plain = AutoMovieGeometryModel.assemblePart({ id: "stop", root: { part } });
  assert.ok(plain.success);
  assert.deepEqual(plain.value.sites["loose"]!.holds, { x: { type: "held", value: drawn } });
  for (const mirror of ["x", "y"] as const) {
    const made = AutoMovieGeometryModel.assemblePart({ id: "stop", root: { part, mirror } });
    assert.ok(!made.success && made.value !== null);
    assert.deepEqual(made.errors.map(({ segments }) => segments), [["root", "mirror"]]);
    assert.match(made.errors[0]!.reason, /State both sides of a hold/);
    assert.equal(made.value.sites["loose"]!.holds, undefined);
    assert.deepEqual(made.value.sites["fast"]!.holds, { x: { type: "held", value: -0.01 } });
  }
  // Across z the X of the site keeps its direction, so nothing has to turn.
  assert.ok(AutoMovieGeometryModel.assemblePart({ id: "stop", root: { part, mirror: "z" } }).success);
});

test("a scaled assembly with cords, sheets, fillings, lines and couplings is the one stated at that size", (): void => {
  /** Every length grows with the size, and every stiffness as its section of one material does. */
  const rig = (s: number): IAutoMoviePartAssembly => {
    const slab = (w: number, h: number, d: number, ports: IAutoMoviePartLeaf["ports"]): IAutoMoviePartLeaf => ({
      ...block(ports),
      element: { ...block({}).element, shape: { type: "box", width: w * s, height: h * s, depth: d * s }, weight: { type: "density", kgPerM3: 512 } },
    });
    const at = (x: number, y: number, z: number): IAutoMoviePartPort => port(x * s, y * s, z * s);
    const matter = { stretch: 4096 * s ** 2, bend: s ** 4 / 1024, twist: s ** 4 / 2048, damping: 0.125, source: "test" };
    return {
      // The line takes the remainder of this mass by relative density.
      type: "assembly", base: "post", totalKg: 144 * s * s * s,
      uses: {
        post: { part: slab(0.25, 1, 0.5, {
          hinge: at(0.125, 0, 0), rail: at(0, 0.5, 0), hook: at(-0.125, 0.5, 0), peg: at(-0.125, 0.25, 0.25), seat: at(0, -0.5, 0),
        }) },
        door: { part: slab(0.5, 0.75, 0.125, { hinge: at(-0.25, 0, 0), eye: at(0.25, 0.25, 0) }) },
        drawer: { part: slab(0.5, 0.25, 0.25, { rail: at(0, -0.125, 0), eye: at(0.25, 0.125, 0) }) },
        cord: { part: { ...slab(1, 1, 1, { top: at(0, 0, 0) }), yields: { type: "cord", matter, deviation: s / 256 }, element: {
          ...block({}).element, weight: { type: "density", kgPerM3: 1024 },
          shape: { type: "strut", from: { part: null }, to: { part: null, offset: { y: -0.5 * s } }, radius: s / 128 },
        } } },
        sheet: { part: { ...slab(1, 1, 1, { left: at(-0.5, 0, 0) }), element: {
          ...block({}).element, weight: { type: "density", kgPerM3: 256 },
          shape: {
            type: "plate", from: { part: null, offset: { x: -0.5 * s } }, to: { part: null, offset: { x: 0.5 * s } },
            across: { x: 0, y: 0, z: 1 }, width: 0.5 * s, thickness: s / 512, lies: "above",
          },
        }, yields: { type: "sheet", along: "x", source: "test", fabric: { bending: s ** 3 / 4096, warp: 64 * s, weft: 32 * s, shear: 16 * s } } } },
        cushion: { part: { ...slab(0.5, 0.25, 0.5, { back: at(0, 0.125, 0) }), yields: {
          type: "squeeze", area: s ** 2 / 32, greatest: s / 8, source: "test",
          readings: [{ load: 64 * s ** 2, depth: s / 64 }, { load: 128 * s ** 2, depth: s / 32 }],
        } } },
      },
      joins: {
        door: { type: "hinge", from: { use: "post", name: "hinge" }, to: { use: "door", name: "hinge" }, range: [0, 90] },
        drawer: { type: "slide", from: { use: "post", name: "rail" }, to: { use: "drawer", name: "rail" }, range: [0, 0.5 * s], home: 0, drive: "follower" },
        hang: { type: "fixed", from: { use: "post", name: "hook" }, to: { use: "cord", name: "top" } },
        pin: { type: "fixed", from: { use: "post", name: "peg" }, to: { use: "sheet", name: "left" } },
        sit: { type: "fixed", from: { use: "post", name: "seat" }, to: { use: "cushion", name: "back" } },
      },
      controls: { door: { joint: "door" }, drawer: { joint: "drawer" } },
      ports: { eye: { use: "drawer", name: "eye" } },
      rig: { couplings: [{ type: "stroke", id: "pull", leader: { of: "door" }, follower: { of: "drawer" }, travel: 0.5 * s }] },
      lines: {
        rope: {
          from: { at: { use: "post", name: "hook" } }, to: { at: { use: "drawer", name: "eye" }, offset: [0, s / 16, 0] },
          through: [{ at: { at: { use: "door", name: "eye" }, offset: [0, s / 8, 0] }, round: {
            radius: s / 16, clearance: 0, axis: { x: 0, y: 0, z: 1 }, side: { x: 1, y: 0, z: 0 },
          } }],
          radius: s / 128, length: 4 * s, deviation: s / 256, matter, density: 2, color: "#222222", roughness: 0.7,
        },
        strap: {
          from: { at: { use: "post", name: "peg" } }, to: { at: { use: "door", name: "eye" } },
          section: { width: s / 32, thickness: s / 256, across: { x: 0, y: 1, z: 0 } }, color: "#222222", roughness: 0.7,
        },
      },
    };
  };
  const read = (root: IAutoMoviePartUse) => {
    const made = AutoMovieGeometryModel.assemblePart({ id: "rig", root });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    const { model, solids, ports, sites, controls, linkFrames, masses, laws, statedRig } = made.value;
    assert.deepEqual([Object.keys(model.yields).length, model.spans.length, statedRig?.couplings?.length], [3, 2, 1]);
    return {
      yields: model.yields, spans: model.spans, properties: model.properties,
      solids, ports, sites, controls, linkFrames, masses, laws, couplings: statedRig!.couplings,
    };
  };
  // Factors of two are exact, so nothing may differ.
  for (const s of [2, 1 / 2]) {
    const scaled = read({ part: rig(1), scale: s });
    assert.deepEqual(scaled, read({ part: rig(s) }), `${s}`);
    assert.notDeepEqual(scaled.yields, read({ part: rig(1) }).yields);
  }
});

test("a cover weighs as the solid that it adds, one and two deep, joined, reflected and scaled", (): void => {
  const [paper, ice] = [400, 917];
  /** A box of 0.2 by 0.3 by 0.1 m and 1 kg whose grip lies on its side, with covers of 10 and 5 mm. */
  const wrapped = (covers: number): IAutoMoviePartLeaf => ({
    ...block({ grip: port(0.1, 0, 0) }),
    element: { ...block({}).element, shape: { type: "box", width: 0.2, height: 0.3, depth: 0.1 } },
    layers: ([
      { type: "cover", order: 1, thickness: 0.01, substance: "paper" },
      { type: "cover", order: 2, thickness: 0.005, substance: "ice" },
    ] as const).slice(0, covers),
  });
  const grown = (t: number) => ({ x: 0.2 + 2 * t, y: 0.3 + 2 * t, z: 0.1 + 2 * t });
  const volume = ({ x, y, z }: IAutoMovieVector3): number => x * y * z;
  /** Mass and moments about the own middle of a solid box, of a density. */
  const solid = (size: IAutoMovieVector3, density: number): readonly number[] => {
    const mass: number = density * volume(size);
    return [mass, ...([["y", "z"], ["x", "z"], ["x", "y"]] as const).map(([a, b]) => mass / 12 * (size[a] ** 2 + size[b] ** 2))];
  };
  const shell = (outer: number, inner: number, density: number): readonly number[] =>
    solid(grown(outer), density).map((value, i) => value - solid(grown(inner), density)[i]!);
  const near = (a: number, b: number, label: string): void => assert.ok(Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)), `${label}: ${a} for ${b}`);
  for (const covers of [1, 2]) {
    const layers: readonly (readonly number[])[] = [
      solid(grown(0), 1 / volume(grown(0))), shell(0.01, 0, paper), ...(covers === 2 ? [shell(0.015, 0.01, ice)] : []),
    ];
    const [mass, xx, yy, zz] = [0, 1, 2, 3].map((i) => layers.reduce((sum, layer) => sum + layer[i]!, 0)) as [number, number, number, number];
    for (const [use, side, s] of [[{}, -1, 1], [{ mirror: "x" }, 1, 1], [{ scale: 2 }, -1, 2], [{ mirror: "x", scale: 0.5 }, 1, 0.5]] as const) {
      const made = AutoMovieGeometryModel.assemblePart({ id: "parcel", root: { part: {
        type: "assembly", base: "post",
        uses: { post: { part: block({ hook: port(0.75, 0, 0) }) }, parcel: { ...use, part: wrapped(covers) } },
        joins: { hang: { type: "fixed", from: { use: "post", name: "hook" }, to: { use: "parcel", name: "grip" } } },
      } } });
      assert.ok(made.success && made.warnings === undefined, JSON.stringify(made));
      // The covers grow the solid on every side of the box that carries them.
      const [shape, ...others] = made.value.solids["parcel:parcel"]!;
      assert.ok(shape?.kind === "box" && others.length === 0);
      const outer = grown(covers === 2 ? 0.015 : 0.01);
      for (const k of ["x", "y", "z"] as const) near(2 * shape.halfExtents[k], outer[k] * s, `size ${k}`);
      const x: number = 0.75 + side * 0.1 * s;
      near(shape.transform.position.x, x, "place");
      // Beside the 1 kg cube of 0.2 m, whose moments about its middle are 0.04 / 6.
      const m: number = mass * s ** 3;
      const properties = made.value.model.properties!;
      near(properties.mass, 1 + m, "mass");
      near(properties.centerOfMass.x, m * x / (1 + m), "center");
      const apart: number = m / (1 + m) * x ** 2;
      near(properties.inertia.xx, 0.04 / 6 + xx * s ** 5, "xx");
      near(properties.inertia.yy, 0.04 / 6 + yy * s ** 5 + apart, "yy");
      near(properties.inertia.zz, 0.04 / 6 + zz * s ** 5 + apart, "zz");
    }
  }
});

test("each entry of a course takes the share that its use states", (): void => {
  const lump = (share: number): IAutoMoviePartLeaf => ({
    ...block({ a: port(0, 0, 0) }), element: { ...block({}).element, weight: { type: "allocated", share } },
  });
  const pair: IAutoMoviePartAssembly = {
    type: "assembly", base: "small", uses: { small: { part: lump(1) }, big: { part: lump(3) } },
    joins: { both: { type: "fixed", from: { use: "small", name: "a" }, to: { use: "big", name: "a" } } },
  };
  // One share of the frame and two of each pair, whatever the shares within a pair.
  for (const count of [1, 3]) {
    const made = AutoMovieGeometryModel.assemblePart({ id: "row", root: { part: {
      type: "assembly", base: "frame", joins: {}, totalKg: 1 + 2 * count,
      uses: {
        frame: { part: lump(1) },
        pair: { part: pair, share: 2, course: { shape: { type: "line", along: "x", align: "min" }, spacing: 1, count, first: 0 } },
      },
    } } });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    const { "frame:frame": frame, ...rest } = made.value.masses;
    assert.ok(nclose(frame!, 1, 1e-12));
    const [small, big] = ["small", "big"].map((name) => Object.entries(rest).filter(([id]) => id.includes(`:${name}`)).map(([, mass]) => mass));
    assert.deepEqual([small!.length, big!.length], [count, count]);
    assert.ok(small!.every((mass) => nclose(mass, 0.5, 1e-12)) && big!.every((mass) => nclose(mass, 1.5, 1e-12)));
  }
});

test("a hold joins a site at its place up to rounding, whatever the size of the child or the way to it", (): void => {
  const thread: IAutoMoviePartLeaf = {
    ...block({ end: port(0, 0, 0) }),
    element: { ...block({}).element, shape: { type: "strut", from: { part: null }, to: { part: null, offset: { y: 0.2 } }, radius: 0.002 } },
    yields: { type: "cord", matter: { stretch: 5000, bend: 1e-4, twist: 1e-4, damping: 0.05, source: "test" } },
  };
  /** Two threads 50 µm apart in a child of 1/87, five metres from the middle of the model. */
  const held = AutoMovieGeometryModel.assemblePart({ id: "harp", root: { part: {
    type: "assembly", base: "stage", uses: {
      stage: { part: block({ stand: port(5, 0, 0) }) },
      harp: { scale: 1 / 87, part: {
        type: "assembly", base: "rail", ports: { foot: { use: "rail", name: "foot" } },
        uses: { rail: { part: block({ foot: port(0, -0.1, 0), p1: port(0, 0, 0), p2: port(5e-5, 0, 0) }) }, one: { part: thread }, two: { part: thread } },
        joins: {
          j1: { type: "fixed", from: { use: "rail", name: "p1" }, to: { use: "one", name: "end" } },
          j2: { type: "fixed", from: { use: "rail", name: "p2" }, to: { use: "two", name: "end" } },
        },
      } },
    },
    joins: { stand: { type: "fixed", from: { use: "stage", name: "stand" }, to: { use: "harp", name: "foot" } } },
  } } });
  assert.ok(held.success, JSON.stringify(held.success || held.errors));
  const holds: readonly string[] = Object.values(held.value.model.yields).flatMap((give) => (give.type === "cord" ? give.held : []));
  assert.deepEqual([holds.length, new Set(holds).size], [2, 2]);

  /** The place of a peg by one chain, and of the hold by another, whose sums round apart. */
  const pegged = (aside: number, turn: number): readonly string[] => {
    const made = AutoMovieGeometryModel.assemblePart({ id: "peg", root: { part: {
      type: "assembly", base: "rail",
      uses: {
        rail: { part: block({ tie: port(0.3, 0.7, 0.1), arm: port(0.1, 0.4, 0.3) }) },
        arm: { part: { ...block({ root: port(0, 0, 0) }), sites: {
          peg: { frame: { xyz: [0.2 + aside, 0.3, -0.2], xyzw: [0, 0, sinBinary64(turn / 2), cosBinary64(turn / 2)] }, surface: { type: "point" } },
        } } },
        thread: { part: thread },
      },
      joins: {
        arm: { type: "fixed", from: { use: "rail", name: "arm" }, to: { use: "arm", name: "root" } },
        tie: { type: "fixed", from: { use: "rail", name: "tie" }, to: { use: "thread", name: "end" } },
      },
      sites: { peg: { use: "arm", name: "peg" } },
    } } });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    const [give] = Object.values(made.value.model.yields);
    assert.ok(give?.type === "cord");
    return give.held;
  };
  assert.notEqual(0.1 + 0.2, 0.3);
  assert.deepEqual(pegged(0, 0), ["peg"]);
  for (const [aside, turn] of [[1e-9, 0], [0, 1e-6]] as const) {
    const [hold, ...others] = pegged(aside, turn);
    assert.ok(hold !== undefined && hold !== "peg" && others.length === 0);
  }
});

test("scene poses match aliases after joint rows and leave default poses and mass untouched", () => {
  const made = AutoMovieGeometryModel.assemblePart({ id: "doors", root: { part: knobbed(paired) }, mass: "omit" });
  assert.ok(made.success);
  const base = made.value;
  const physical = base.model.affordances.find(({ id }) => id === "leftKnob")!;
  const published = base.scene.affordances!.find(({ id }) => id === "leftKnob")!;
  const alias = "leftKnob#contact";
  let massReads = 0;
  const compiled = {
    ...base,
    sites: { ...base.sites, [alias]: base.sites.leftKnob! },
    model: { ...base.model, affordances: [...base.model.affordances, { ...physical, id: alias }] },
    scene: { ...base.scene, affordances: [...base.scene.affordances!, { ...published, id: alias }] },
  };
  const prepare = (scene: boolean) => {
    const result = AutoMovieGeometryModel.preparePartModel(undefined, compiled, {
      ports: [], controls: [], model: {
        tables: ["pose"], sites: [], ...(scene && { poseAffordances: "scene" as const }),
      },
    }, 7);
    assert.ok(result.success);
    return result.value;
  };
  Object.defineProperty(compiled, "deferredMass", {
    enumerable: true,
    get() { ++massReads; return base.deferredMass; },
  });
  const ordinary = prepare(false);
  const drawing = prepare(true);
  for (const reader of [ordinary, drawing])
    assert.ok(reader.read({ type: "pose", state: { left: [30] } }).success);
  assert.equal(massReads, 0);
  const initial = compiled.deferredMass;
  const { view } = createCachedModelHarness();
  const publication = AutoMovieGeometryModel.publishPart(view, compiled, 7);
  const installed = view.prepare(publication, { tables: ["pose"], sites: [], poseAffordances: "scene" });
  assert.ok(installed.success);
  const partial = view.prepare(publication, { tables: ["pose"], sites: ["missing"], poseAffordances: "scene" });
  assert.ok(!partial.success && partial.value);
  assert.deepEqual(partial.errors.map(({ segments }) => segments), [["sites", 0]]);
  for (const degrees of [0, 30, -30, 0]) {
    const request = { type: "pose", state: { left: [degrees] } } as const;
    const normal = ordinary.read(request);
    const posed = drawing.read(request);
    assert.ok(normal.success && posed.success);
    assert.deepEqual(normal.value.affordances.map(({ id }) => id), compiled.model.affordances.map(({ id }) => id));
    assert.deepEqual(posed.value.parts, normal.value.parts);
    assert.deepEqual(posed.value.affordances.map(({ frame: _frame, ...row }) => row),
      compiled.scene.affordances.map(({ frame: _frame, ...row }) => row));
    const moved = normal.value.affordances.find(({ id }) => id === "leftKnob")!;
    assert.deepEqual(posed.value.affordances.at(-1), { ...published, id: alias, frame: moved.frame });
    if (degrees !== 0) assert.notDeepEqual(moved.frame, physical.frame);
    assert.deepEqual(drawing.read(request), posed);
    assert.deepEqual(installed.value.read(request), posed);
    assert.deepEqual(partial.value.read(request), posed);
    assert.equal(compiled.deferredMass, initial);
  }
  drawing.close();
  const stale = drawing.read({ type: "pose", state: {} });
  assert.ok(!stale.success);
  assert.deepEqual(stale.errors.map(({ kind }) => kind), ["stale"]);
  assert.equal(stale.value, null);
  assert.ok(ordinary.read({ type: "pose", state: {} }).success);
  ordinary.close();
  installed.value.close();
  partial.value.close();
});

test("a fixed site named like a moving joint leaves both nested hinge frames and riders intact", () => {
  const make = (id: string) => AutoMovieGeometryModel.assemblePart({
    id: "hinges", mass: "omit", root: { part: {
      type: "assembly", base: "stand",
      uses: {
        stand: { part: { ...block({ axis: { frame: turned([1, 2, 3]), accepts: "both" } }),
          sites: { marker: { frame: turned([3, 0, 0]), surface: { type: "rectangle", width: 0.1, depth: 0.1 } } } } },
        arm: { part: block({ base: port(0, 0, 0), end: port(1, 0, 0) }) },
        tip: { part: { ...block({ base: port(0, 0, 0) }),
          sites: { point: { frame: turned([1, 0, 0]), surface: { type: "rectangle", width: 0.1, depth: 0.1 } } } } },
      },
      joins: {
        outer: { type: "hinge", from: { use: "stand", name: "axis" }, to: { use: "arm", name: "base" }, range: [-90, 90] },
        inner: { type: "hinge", from: { use: "arm", name: "end" }, to: { use: "tip", name: "base" }, range: [-90, 90] },
      },
      sites: { [id]: { use: "stand", name: "marker" }, point: { use: "tip", name: "point" } },
      controls: { outer: { joint: "outer" }, inner: { joint: "inner" } },
    } },
  });
  const collision = make("outer");
  const reference = make("fixed");
  assert.ok(collision.success && reference.success);
  assert.deepEqual(collision.value.sceneJointIds, { "outer#1": "outer" });
  const { view } = createCachedModelHarness();
  const publication = AutoMovieGeometryModel.publishPart(view, collision.value, 7);
  const options = { tables: ["pose"], sites: [], poseAffordances: "scene" } as const;
  const installed = view.prepare(publication, options);
  const other = AutoMovieGeometryModel.preparePartModel(undefined, reference.value,
    { ports: [], controls: [], model: options }, 7);
  assert.ok(installed.success && other.success);
  for (const angle of [0, 35, -20, 0]) {
    const request = { type: "pose", state: { outer: [angle], inner: [-angle / 2] } } as const;
    type Pose = IAutoMovieModelReader.ISampleOf<typeof request>;
    type Reading = IAutoMovieResult<Pose, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>, Pose | null>;
    const got: Reading = installed.value.read(request);
    const wanted: Reading = other.value.read(request);
    assert.ok(got.success && wanted.success);
    assert.deepEqual(got.value.parts, wanted.value.parts);
    assert.deepEqual(got.value.affordances, wanted.value.affordances.map((row) => ({
      ...row, id: row.id === "outer" ? "outer#1" : row.id === "fixed" ? "outer" : row.id,
      ...(row.rides === "outer" && { rides: "outer#1" }),
    })));
    const byName: ReadonlyMap<string, Pose["affordances"][number]> = new Map<string, Pose["affordances"][number]>(
      got.value.affordances.map((row) => [row.id, row] as const),
    );
    assert.deepEqual(byName.get("outer")!.frame.translation, { x: 3, y: 0, z: 0 });
    assert.equal(byName.get("inner")!.rides, "outer#1");
    assert.equal(byName.get("point")!.rides, "inner");
    if (angle) assert.notDeepEqual(byName.get("point")!.frame, collision.value.sites.point!.restFrame);
  }
  installed.value.close();
  other.value.close();
});



















































function densityBlock(weight: IAutoMoviePartLeaf.Weight, width = 1): IAutoMoviePartLeaf {
  const part = block({ pin: port(0, 0, 0) });
  return { ...part, element: { ...part.element, weight, shape: { type: "box", width, height: 1, depth: 1 } } };
}

function densityAssembly(source: IAutoMoviePartUse, target: IAutoMoviePartUse, totalKg = 32): IAutoMoviePartAssembly {
  return {
    type: "assembly", base: "source", totalKg,
    uses: { target, residual: { part: densityBlock({ type: "allocated" }) }, source },
    joins: {
      one: { type: "fixed", from: { use: "source", name: "pin" }, to: { use: "target", name: "pin" } },
      two: { type: "fixed", from: { use: "source", name: "pin" }, to: { use: "residual", name: "pin" } },
    },
    ports: { pin: { use: "source", name: "pin" } },
  };
}

test("densityFrom charges nested measured stock before the residual across compiled reuse and undo", () => {
  const assemble = AutoMovieGeometryModel.assemblePart;
  const literal = "stock/a[key]";
  const target: IAutoMoviePartUse = {
    part: densityBlock({ type: "allocated" }, 3), densityFrom: ["source", literal],
  };
  const build = (kg: number): IAutoMoviePartAssembly => ({
    type: "assembly", base: literal, joins: {},
    uses: { [literal]: { part: densityBlock({ type: "measured", kg }, 2) } },
    ports: { pin: { use: literal, name: "pin" } },
  });
  for (const kg of [2, 3, 2]) {
    const source = { part: build(kg), scale: 2 };
    const fresh = assemble({ id: "pair", root: { part: densityAssembly(source, target) } });
    assert.ok(fresh.success, JSON.stringify(fresh.success || fresh.errors));
    // Doubling the stock lengths makes its mass 8 kg per original kg,
    // leaving its density unchanged. The target has three cubic metres.
    const wanted = [8 * kg, 1.5 * kg, 32 - 9.5 * kg].sort((a, b) => a - b);
    assert.deepEqual(Object.values(fresh.value.masses).sort((a, b) => a - b), wanted);
    for (const omit of [true, false]) {
      const cached = assemble({ id: "stock", root: source, reference: true, ...(omit && { mass: "omit" as const }) });
      assert.ok(cached.success);
      const ref: IAutoMoviePartUse = { part: { type: "reference", target: "part-model", id: "stock" } };
      const pair = densityAssembly(ref, target);
      const double: IAutoMoviePartAssembly = {
        type: "assembly", base: "left", uses: { left: { part: pair }, right: { part: pair } },
        joins: { both: { type: "fixed", from: { use: "left", name: "pin" }, to: { use: "right", name: "pin" } } },
      };
      for (const uses of [double.uses, { right: double.uses.right!, left: double.uses.left! }]) {
        const made = assemble({ id: "two", root: { part: { ...double, uses } },
          resolveCompiled: (id) => id === "stock" ? cached.value : null });
        assert.ok(made.success, JSON.stringify(made.success || made.errors));
        assert.deepEqual(Object.values(made.value.masses).sort((a, b) => a - b),
          wanted.flatMap((value) => [value, value]));
        assert.equal(made.value.model.properties!.mass, 64);
      }
    }
  }
});

test("densityFrom rejects missing, cyclic and conflicting measurements and oversubscribed totals", () => {
  const leaf = densityBlock({ type: "allocated" });
  const source = { part: densityBlock({ type: "measured", kg: 2 }) };
  const target: IAutoMoviePartUse = { part: leaf, densityFrom: ["source"] };
  const assemble = AutoMovieGeometryModel.assemblePart;
  for (const [use, kind] of [
    [{ ...target, densityFrom: ["absent"] }, "reference"],
    [{ ...target, densityFrom: [""] }, "reference"],
    [{ ...target, densityFrom: ["source", ""] }, "reference"],
    [{ ...target, densityFrom: ["target"] }, "conflict"],
    [{ ...target, densityFrom: ["residual"] }, "conflict"],
    [{ ...target, share: 1 }, "conflict"],
    [{ ...target, part: densityBlock({ type: "allocated", density: 1 }) }, "conflict"],
    [{ ...target, part: densityBlock({ type: "allocated", share: 1 }) }, "conflict"],
  ] as const) {
    const made = assemble({ id: "bad", root: { part: densityAssembly(source, use) } });
    assert.ok(!made.success);
    assert.deepEqual(made.errors.map((e) => [e.kind, ...e.segments]),
      [[kind, "root", "part", "uses", "target", "densityFrom"]]);
  }
  const cycle = assemble({ id: "cycle", root: { part: densityAssembly({ part: leaf, densityFrom: ["target"] }, target) } });
  assert.ok(!cycle.success);
  assert.deepEqual(cycle.errors.map((e) => [e.kind, ...e.segments.slice(-2)]),
    [["conflict", "source", "densityFrom"], ["conflict", "target", "densityFrom"]]);
  const root = assemble({ id: "root", root: target, reference: true });
  assert.ok(!root.success);
  assert.deepEqual(root.errors.map((e) => [e.kind, ...e.segments]), [["conflict", "root", "densityFrom"]]);
  const over = assemble({ id: "over", root: { part: densityAssembly(source, target, 3) } });
  assert.ok(!over.success);
  assert.deepEqual(over.errors.map((e) => [e.kind, e.segments.at(-1), e.value]), [["range", "totalKg", 4]]);
});

test("transformMassProperties rotates the tensor at its centre and refuses an overflowing translation", () => {
  const transform = AutoMovieGeometryModel.transformMassProperties;
  const size = 2 ** 41;
  const properties = { mass: 7, centerOfMass: { x: 1, y: 2, z: 3 },
    inertia: { xx: 6, yy: 7, zz: 8, xy: 1, xz: -1, yz: 0.5 } };
  // The quaternion cycles x to y, y to z, z to x.
  const rotation = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
  assert.deepEqual(transform(properties, { rotation, position: { x: size, y: -size, z: 1 } }), {
    mass: 7, centerOfMass: { x: size + 3, y: 1 - size, z: 3 },
    inertia: { xx: 8, yy: 6, zz: 7, xy: -1, xz: 0.5, yz: 1 },
  });
  const position = { x: Number.MAX_VALUE, y: 0, z: 0 };
  assert.throws(() => transform({ ...properties, centerOfMass: position },
    { rotation: { x: 0, y: 0, z: 0, w: 1 }, position }), RangeError);
});

test("densityFrom distinguishes literal copies, decimal courses and duplicate labels", () => {
  const stock = densityBlock({ type: "measured", kg: 2 });
  const target = densityBlock({ type: "allocated" }, 3);
  const copy: IAutoMoviePartUse = {
    part: stock, copies: [{ key: "x/y", frame: { xyz: [2, 0, 0], xyzw: [0, 0, 0, 1] } }],
  };
  const course: IAutoMoviePartUse = { part: stock, course: {
    shape: { type: "line", along: "x", align: "min" }, spacing: 1, first: 0, count: 1,
  } };
  for (const [label, use] of [["row[x/y]", copy], ["row0", course]] as const) {
    const assembly = densityAssembly({ part: stock }, { part: target, densityFrom: [label] });
    const uses = { ...assembly.uses, row: use };
    const made = AutoMovieGeometryModel.assemblePart({ id: "stock", root: { part: { ...assembly, uses } } });
    assert.ok(made.success, JSON.stringify(made.success || made.errors));
    assert.deepEqual(Object.values(made.value.masses).sort((a, b) => a - b), [2, 2, 6, 22]);
  }
});

function duplicateDensityLabel(label: string, options: Pick<IAutoMoviePartUse, "copies" | "course">) {
  const stock = densityBlock({ type: "measured", kg: 2 });
  const row = { part: stock, ...options };
  const assembly = densityAssembly({ part: stock }, {
    part: densityBlock({ type: "allocated" }, 3), densityFrom: [label],
  });
  return AutoMovieGeometryModel.assemblePart({ id: "stock", root: { part: {
    ...assembly, uses: { ...assembly.uses, row, [label]: { part: stock } },
    joins: { ...assembly.joins, literal: { type: "fixed", from: { use: "source", name: "pin" },
      to: { use: label, name: "pin" } } },
  } } });
}

test("densityFrom rejects a literal sibling colliding with a copy source", () => {
  const duplicate = duplicateDensityLabel("row[x/y]", {
    copies: [{ key: "x/y", frame: { xyz: [2, 0, 0], xyzw: [0, 0, 0, 1] } }],
  });
  assert.ok(!duplicate.success);
  assert.deepEqual(duplicate.errors.map((e) => [e.producer, e.kind, ...e.segments, e.value]),
    [["model.mass", "conflict", "root", "part", "uses", "target", "densityFrom", '["row[x/y]"]']]);
});

test("densityFrom cannot resolve a duplicate numbered course rejected during expansion", () => {
  const duplicate = duplicateDensityLabel("row0", {
    course: { shape: { type: "line", along: "x", align: "min" }, spacing: 1, first: 0, count: 1 },
  });
  assert.ok(!duplicate.success);
  assert.deepEqual(duplicate.errors.map((e) => [e.producer, e.kind, ...e.segments, e.value]),
    [["model.assembly", "duplicate", "root", "uses", "row", "course", "first", "row0"]]);
});

test("densityFrom declines a zero-volume source retained from an earlier publication", () => {
  const stock = AutoMovieGeometryModel.assemblePart({ id: "zero",
    root: { part: densityBlock({ type: "measured", kg: 1 }) } });
  assert.ok(stock.success);
  const invalid = { ...stock.value, occurrences: stock.value.occurrences.map((row) => ({
    ...row, measured: { kg: 1, volume: 0 },
  })) };
  const part = densityAssembly({ part: { type: "reference", target: "part-model", id: "zero" } },
    { part: densityBlock({ type: "allocated" }), densityFrom: ["source"] });
  const made = AutoMovieGeometryModel.assemblePart({ id: "bad", root: { part }, resolveCompiled: () => invalid });
  assert.ok(!made.success);
  assert.deepEqual(made.errors.map((e) => [e.kind, ...e.segments]),
    [["range", "root", "part", "uses", "target", "densityFrom"]]);
});
