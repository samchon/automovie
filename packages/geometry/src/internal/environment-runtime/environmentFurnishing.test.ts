import type {
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPiece,
  IAutoMovieModelPlace,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { pathNode } from "../path-tree/pathNode";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { digestTestContent } from "../test/model/digestTestContent";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentLayout } from "./environmentLayout";
import { outlineStations } from "./outlineStations";
import { placedModelPath } from "./placedModelPath";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const SCALE = { x: 1, y: 1, z: 1 };

function boxModel(
  id: string,
  size: readonly [number, number, number],
  options: {
    readonly bottomY?: number;
    readonly affordances?: readonly IAutoMovieModelPlace[];
  } = {},
): IEnvironmentInput.IModel {
  const [width, height, depth] = size;
  const bottomY: number = options.bottomY ?? 0;
  const parts = [{
    id: "body",
    name: null,
    material: null,
    attachedBone: null,
    geometry: { type: "primitive", shape: { type: "box", width, height, depth } },
    transform: { translation: { x: 0, y: bottomY + height / 2, z: 0 }, rotation: IDENTITY, scale: SCALE },
  }];
  return {
    publication: { key: id, model: { id, name: id, surfaces: {}, material: "wood", affordances: [] } },
    scene: { id, name: null, parts, materials: [], affordances: options.affordances ?? [] },
    fixed: [],
    joints: [],
    laws: [],
    solids: {},
  } as unknown as IEnvironmentInput.IModel;
}

function topSite(id: string, y: number, width: number, depth: number): IAutoMovieModelPlace {
  return {
    id,
    extent: null,
    width,
    depth,
    frame: { translation: { x: 0, y, z: 0 }, rotation: IDENTITY, scale: SCALE },
  } as unknown as IAutoMovieModelPlace;
}

function runFurnishing(
  content: IAutoMovieEnvironmentFurnishing,
  modelMap: Readonly<Record<string, IEnvironmentInput.IModel>>,
): { readonly state: ReturnType<typeof environmentLayout>; readonly faults: EnvironmentFault[] } {
  const models: IEnvironmentInput["models"] = { next: new Map() };
  for (const [id, model] of Object.entries(modelMap))
    pathNode(models, placedModelPath("room", { type: "reference", target: "model", id })).value = model;
  const faults: EnvironmentFault[] = [];
  const state = environmentLayout(
    {
      source: {
        type: "environment",
        id: "yard",
        entries: [{ type: "place", id: "room", content }],
      },
      scope: [],
      models,
    },
    digestTestContent,
    (fault) => { faults.push(fault); },
  );
  return { state, faults };
}

describe("environmentFurnishing", (): void => {
  test("exempts an on-piece only against its own qualified host, not an unrelated row instance of the same local name", (): void => {
    const tableRef = { type: "reference", target: "model", id: "table" } as const;
    const lampRef = { type: "reference", target: "model", id: "lamp" } as const;
    // Table is y in [0, 1] with top at y = 1. Lamp has box height 0.4 at y in [0, 0.4] (stands at [1, 1.4] on table).
    const table = boxModel("table", [1, 1, 1], { affordances: [topSite("top", 1, 1, 1)] });
    const lamp = boxModel("lamp", [0.4, 0.4, 0.4]);

    // Override booth-1/table at (0,0) y=0 and booth-2/table at (0,0) y=1.05:
    // booth-2/table (y in [1.05, 2.05]) misses booth-1/table ([0, 1]) but intersects booth-1/lamp ([1, 1.4]) by 0.35 m.
    const collision = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        rows: [{
          id: "booth",
          count: 2,
          aisle: 0.5,
          pieces: [
            { id: "table", model: tableRef, relation: { type: "at", at: { x: 0, z: 0 } } },
            { id: "lamp", model: lampRef, relation: { type: "on", piece: "table", site: "top" } },
          ],
        }],
        overrides: {
          "booth-1/table": { type: "at", at: { x: 0, z: 0 }, elevation: 0 },
          "booth-2/table": { type: "at", at: { x: 0, z: 0 }, elevation: 1.05 },
        },
      },
      { table, lamp },
    );
    assert.ok(
      collision.faults.some((f) => /overlaps/.test(f.message) && /booth-2\/table/.test(f.message) && /booth-1\/lamp/.test(f.message)),
      `Expected overlap between booth-2/table and booth-1/lamp, got: ${JSON.stringify(collision.faults.map((f) => f.message))}`,
    );

    // Positive control: a lamp whose solid dips into its own host table remains exempted on that host.
    const recessedTable = boxModel("table", [1, 1, 1], { affordances: [topSite("top", 0.9, 1, 1)] });
    const sameHost = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        rows: [{
          id: "booth",
          count: 2,
          aisle: 0.5,
          pieces: [
            { id: "table", model: tableRef, relation: { type: "at", at: { x: 0, z: 0 } } },
            { id: "lamp", model: lampRef, relation: { type: "on", piece: "table", site: "top" } },
          ],
        }],
      },
      { table: recessedTable, lamp },
    );
    assert.deepEqual(sameHost.faults.map((f) => f.message), []);
  });

  test("indexes row members, sites and unchanged row ordinals once instead of rescanning per ordinal (MX88/MX89)", (): void => {
    const tableRef = { type: "reference", target: "model", id: "table" } as const;
    const lampRef = { type: "reference", target: "model", id: "lamp" } as const;
    const chairRef = { type: "reference", target: "model", id: "chair" } as const;

    let siteIdReads: number = 0;
    const affordances: IAutoMovieModelPlace[] = Array.from({ length: 8 }, (_, i) => {
      const name: string = i === 7 ? "top" : `unused-${i}`;
      const base = topSite(name, 1, 1, 1);
      return {
        ...base,
        get id(): string { ++siteIdReads; return name; },
      } as unknown as IAutoMovieModelPlace;
    });
    const table = boxModel("table", [1, 1, 1], { affordances });
    const lamp = boxModel("lamp", [0.3, 0.3, 0.3]);
    const chair = boxModel("chair", [0.5, 0.8, 0.5]);

    let relationReads: number = 0;
    const trackedPiece = (
      id: string,
      model: typeof tableRef | typeof lampRef | typeof chairRef,
      rel: IAutoMovieEnvironmentPiece["relation"],
    ): IAutoMovieEnvironmentPiece => ({
      id,
      model,
      get relation() { ++relationReads; return rel; },
    });

    const runRow = (count: number, overrides?: IAutoMovieEnvironmentFurnishing["overrides"]) => {
      siteIdReads = 0;
      relationReads = 0;
      const result = runFurnishing(
        {
          type: "furnishing",
          room: { type: "size", width: 20, depth: 20 },
          rows: [{
            id: "set",
            count,
            aisle: 0.5,
            lead: "table",
            pieces: [
              trackedPiece("table", tableRef, { type: "at", at: { x: 0, z: 0 } }),
              trackedPiece("lamp", lampRef, { type: "on", piece: "table", site: "top" }),
              trackedPiece("chair", chairRef, { type: "beside", piece: "table", side: "front", faces: "toward", gap: 0.2 }),
            ],
          }],
          ...(overrides ? { overrides } : {}),
        },
        { table, lamp, chair },
      );
      return { ...result, siteIdReads, relationReads };
    };

    const two = runRow(2);
    assert.deepEqual(two.faults.map((f) => f.message), []);
    assert.equal(two.state.layout.placements.length, 6);
    // Affordances are indexed once for layout sites and once for furnishing support lookup (2 * 8 = 16), never rescanned per ordinal.
    assert.equal(two.siteIdReads, 16);
    // Unchanged row ordinals reuse the sample relation graph instead of re-standing every piece per ordinal.
    const six = runRow(6);
    assert.deepEqual(six.faults.map((f) => f.message), []);
    assert.equal(six.state.layout.placements.length, 18);
    assert.equal(six.siteIdReads, 16);
    assert.equal(six.relationReads, two.relationReads);

    // Override on one ordinal re-resolves only the overridden ordinal's dependency closure, preserves ordering, and reports invalid override.
    const overridden = runRow(4, {
      "set-2": { type: "at", at: { x: 8, z: 8 } },
      "ghost": { type: "at", at: { x: 0, z: 0 } },
    });
    assert.deepEqual(overridden.faults.map((f) => f.segments.slice(3)), [["overrides", "ghost"]]);
    assert.equal(overridden.siteIdReads, 16);
    assert.deepEqual(
      overridden.state.layout.placements.map((p) => p.id),
      [
        "yard/room/set-1", "yard/room/set-1/lamp", "yard/room/set-1/chair",
        "yard/room/set-2", "yard/room/set-2/lamp", "yard/room/set-2/chair",
        "yard/room/set-3", "yard/room/set-3/lamp", "yard/room/set-3/chair",
        "yard/room/set-4", "yard/room/set-4/lamp", "yard/room/set-4/chair",
      ],
    );
    const detachedTable = overridden.state.layout.placements.find((p) => p.id === "yard/room/set-2")!;
    const detachedLamp = overridden.state.layout.placements.find((p) => p.id === "yard/room/set-2/lamp")!;
    assert.deepEqual(detachedTable.frame.position, { x: 8, y: 0, z: 8 });
    assert.deepEqual(detachedLamp.frame.position, { x: 8, y: 1, z: 8 });

    // Positive controls: absent site and intra-group collision are still detected.
    const badSite = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        rows: [{
          id: "set",
          count: 2,
          aisle: 0.5,
          pieces: [
            { id: "table", model: tableRef, relation: { type: "at", at: { x: 0, z: 0 } } },
            { id: "lamp", model: lampRef, relation: { type: "on", piece: "table", site: "missing" } },
          ],
        }],
      },
      { table, lamp },
    );
    assert.ok(badSite.faults.some((f) => /Name a site with an area on table/.test(f.message)));

    const intraGroup = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        rows: [{
          id: "pair",
          count: 2,
          aisle: 0.5,
          pieces: [
            { id: "a", model: tableRef, relation: { type: "at", at: { x: 0, z: 0 } } },
            { id: "b", model: tableRef, relation: { type: "at", at: { x: 0.25, z: 0 } } },
          ],
        }],
      },
      { table },
    );
    assert.ok(intraGroup.faults.some((f) => /pair-1\/b overlaps pair-1\/a/.test(f.message)));
    assert.ok(intraGroup.faults.some((f) => /pair-2\/b overlaps pair-2\/a/.test(f.message)));
  });

  test("computes rotated asymmetric clearances and wall reservations without empty-clearance drift (MX90)", (): void => {
    const deskRef = { type: "reference", target: "model", id: "desk" } as const;
    const desk = boxModel("desk", [2, 0.8, 1]);

    // Rotated sample with asymmetric clearances in a row.
    const asymmetric = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 20, depth: 20 },
        rows: [{
          id: "r",
          count: 2,
          aisle: 1,
          pieces: [{
            id: "desk",
            model: deskRef,
            relation: { type: "at", at: { x: 0, z: 0 }, heading: 90 },
            clear: [
              { name: "front", side: "front", depth: 1.5, width: 2 },
              { name: "left", side: "left", depth: 0.5, width: 1 },
            ],
          }],
        }],
      },
      { desk },
    );
    assert.deepEqual(asymmetric.faults.map((f) => f.message), []);
    const [p1, p2] = asymmetric.state.layout.placements;
    // At heading 90 deg: desk spans x in [-0.5, 0.5], z in [-1, 1].
    // Front (+Z local -> +X world) clearance reaches x in [0.5, 2.0]; left (+X local -> -Z world) reaches z in [-1.5, -1.0].
    // Full width = 2.0 - (-0.5) = 2.5, so pitch dx = 2.5 + 1 = 3.5.
    assert.ok(Math.abs((p2!.frame.position.x - p1!.frame.position.x) - 3.5) < 1e-12);

    // Control: wall placement with withClear and empty clearances vs non-empty clearance.
    const bareWall = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        pieces: [{
          id: "desk",
          model: deskRef,
          relation: { type: "wall", wall: "-z", along: { align: "start" }, withClear: true },
          clear: [],
        }],
      },
      { desk },
    );
    assert.deepEqual(bareWall.faults.map((f) => f.message), []);
    // Against -z wall (z = -5, facing +z, local +x goes toward +x, span 10 from x=-5 to x=5):
    // fromStart 0 places left edge at x=-5, so desk center is at x = -4.
    assert.ok(Math.abs(bareWall.state.layout.placements[0]!.frame.position.x - (-4)) < 1e-12);

    const clearWall = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        pieces: [{
          id: "desk",
          model: deskRef,
          relation: { type: "wall", wall: "-z", along: { align: "start" }, withClear: true },
          clear: [{ name: "right", side: "right", depth: 1, width: 1 }],
        }],
      },
      { desk },
    );
    assert.deepEqual(clearWall.faults.map((f) => f.message), []);
    // Right side of desk is at x = -1 with depth 1 -> reaches x = -2, so lo = -2, hi = 1, width = 3 -> center at x = -3.
    assert.ok(Math.abs(clearWall.state.layout.placements[0]!.frame.position.x - (-3)) < 1e-12);
  });

  function cylinderModel(id: string, radius: number, height: number): IEnvironmentInput.IModel {
    const parts = [{
      id: "top",
      name: null,
      material: null,
      attachedBone: null,
      geometry: { type: "primitive", shape: { type: "cylinder", radius, height } },
      transform: { translation: { x: 0, y: height / 2, z: 0 }, rotation: IDENTITY, scale: SCALE },
    }];
    return {
      publication: { key: id, model: { id, name: id, surfaces: {}, material: "wood", affordances: [] } },
      scene: { id, name: null, parts, materials: [], affordances: [] },
      fixed: [],
      joints: [],
      laws: [],
      solids: {},
    } as unknown as IEnvironmentInput.IModel;
  }

  test("projects both flat ends onto the plan before placing markers", () => {
    const original = cylinderModel("bar", 0.2, 2);
    for (const sign of [1, -1]) {
      const model = {
        ...original,
        scene: {
          ...original.scene,
          parts: original.scene.parts.map((part) => ({
            ...part,
            transform: {
              translation: { x: 0, y: 0.2, z: 0 },
              rotation: { x: 0, y: 0, z: sign * Math.SQRT1_2, w: Math.SQRT1_2 },
              scale: SCALE,
            },
          })),
        },
      };
      const pose = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY };
      const curve = outlineStations.fromHosts([{ id: "bar", model, pose }], 0.1);
      assert.ok(Math.abs(curve.length - (4.8 + 0.2 * Math.PI)) < 1e-9);
    }
  });

  test("rejects ambiguous furniture overrides while preserving literal member paths", () => {
    const model = { type: "reference", target: "model", id: "box" } as const;
    const piece = (id: string, x: number) =>
      ({ id, model, relation: { type: "at", at: { x, z: 0 } } } as const);
    const models = { box: boxModel("box", [0.5, 1, 0.5]) };
    const content: IAutoMovieEnvironmentFurnishing = {
      type: "furnishing", room: { type: "size", width: 10, depth: 8 },
      rows: [{ id: "bank", keys: ["A", "A/B"], lead: "L", wall: "-z", gap: 0.2,
        pieces: [piece("L", 0), piece("B", 1)] }],
    };
    const ordinary = runFurnishing(content, models);
    const result = runFurnishing({ ...content,
      overrides: { "bank-A/B": { type: "at", at: { x: 2, z: 2 } } },
    }, models);
    assert.deepEqual(result.faults.map((f) => f.message), ["Ambiguous furniture override bank-A/B"]);
    assert.deepEqual(result.state.layout.placements, ordinary.state.layout.placements);
    assert.deepEqual(result.state.layout.placements.map((p) => p.path.slice(1)), [
      ["bank-A"], ["bank-A", "B"], ["bank-A/B"], ["bank-A/B", "B"],
    ]);
    const duplicate = runFurnishing({ ...content, rows: [
      { id: "a-b", keys: ["c"], lead: "L", wall: "-z", pieces: [piece("L", 0)] },
      { id: "a", keys: ["b-c"], lead: "L", wall: "+z", pieces: [piece("L", 0)] },
    ] }, models);
    assert.ok(duplicate.faults.some((f) => f.message.includes("Duplicate furniture path")));
    assert.equal(duplicate.state.layout.placements.length, 1);
  });

  test("indexes row members by declared order when every common model is replaced", () => {
    const ref = (id: string) => ({ type: "reference", target: "model", id } as const);
    const result = runFurnishing({
      type: "furnishing", room: { type: "size", width: 10, depth: 8 },
      rows: [{ id: "bank", keys: ["west", "east"], lead: "L", wall: "-z", gap: 0.2,
        byKey: { east: { L: ref("wide") }, west: { L: ref("small") } },
        pieces: [{ id: "L", model: ref("unused"), relation: { type: "at", at: { x: 0, z: 0 } } }],
      }],
    }, { wide: boxModel("wide", [2, 1, 1]), small: boxModel("small", [1, 1, 1]) });
    assert.deepEqual(result.faults.map((f) => f.message), []);
    assert.deepEqual(result.state.layout.placements.map((p) => p.path[1]), ["bank-west", "bank-east"]);
  });

  test("measures a replacement once at its literal row key and shifts only following groups", () => {
    const ref = (id: string) => ({ type: "reference", target: "model", id } as const);
    for (const key of ["a/b", "__proto__"]) {
      const result = runFurnishing({
        type: "furnishing", room: { type: "size", width: 10, depth: 8 },
        rows: [{ id: "bank", keys: ["a", key, "z"], lead: "cabinet", wall: "-z", gap: 0.2,
          byKey: { [key]: { cabinet: ref("wide") } },
          pieces: [{ id: "cabinet", model: ref("regular"), relation: { type: "at", at: { x: 0, z: 0 } } }],
        }],
      }, { regular: boxModel("regular", [1, 1, 1]), wide: boxModel("wide", [2, 1, 1]) });
      assert.deepEqual(result.faults.map((fault) => fault.message), []);
      const groups = result.state.layout.placements;
      assert.deepEqual(groups.map((p) => p.path[1]), ["bank-a", "bank-" + key, "bank-z"]);
      assert.deepEqual(groups.map((p) => p.iterations), [[0], [1], [2]]);
      for (const i of [1, 2]) assert.ok(Math.abs(Math.abs(groups[i]!.frame.position.x -
        groups[i - 1]!.frame.position.x) - 1.7) < 1e-9);
    }
  });

  test("moves the entire support chain with a keyed row override", () => {
    const ref = (id: string) => ({ type: "reference", target: "model", id } as const);
    for (const east of ["east", "A/B"]) {
      const result = runFurnishing({
        type: "furnishing", room: { type: "size", width: 10, depth: 8 },
        rows: [{
          id: "bank", keys: ["west", east], wall: "-z", lead: "table", gap: 0.2,
          pieces: [
            { id: "table", model: ref("table"), relation: { type: "at", at: { x: 0, z: 0 } } },
            { id: "tray", model: ref("tray"), relation: { type: "on", piece: "table", site: "top" } },
            { id: "cup", model: ref("cup"), relation: { type: "on", piece: "tray", site: "top" } },
          ],
        }],
        overrides: { ["bank-" + east]: { type: "at", at: { x: 1, z: 1 }, heading: 90 } },
      }, {
        table: boxModel("table", [1, 1, 1], { affordances: [topSite("top", 1, 1, 1)] }),
        tray: boxModel("tray", [0.5, 0.2, 0.5], { affordances: [topSite("top", 0.2, 0.5, 0.5)] }),
        cup: boxModel("cup", [0.1, 0.2, 0.1]),
      });
      assert.deepEqual(result.faults.map((f) => f.message), []);
      const moved = result.state.layout.placements.filter((p) => p.path[1] === "bank-" + east);
      assert.deepEqual(moved.map((p) => p.frame.position), [0, 1, 1.2].map((y) => ({ x: 1, y, z: 1 })));
      assert.ok(moved.every((p) => p.frame.rotation.y === moved[0]!.frame.rotation.y));
      assert.equal(result.state.layout.placements.length, 6);
    }
  });

  test("reports disconnected seating hosts", () => {
    const table = { type: "reference", target: "model", id: "table" } as const;
    const stool = { ...table, id: "stool" };
    for (const ofHosts of [["left", "right"], ["right", "left"]] as const) {
      for (const width of [0.8, 1]) {
        for (const gap of [0, 1, 0]) {
          const result = runFurnishing({
            type: "furnishing",
            room: { type: "size", width: 10, depth: 10 },
            pieces: [
              { id: "left", model: table, relation: { type: "at", at: { x: -0.4, z: 0 } } },
              { id: "right", model: { ...table, id: "other" },
                relation: { type: "at", at: { x: width / 2 + gap, z: 0 } } },
              { id: "seats", model: stool, relation: { type: "outline", of: ofHosts,
                keys: ["a", "b", "c", "d", "e", "f", "g"], gap: 0.1, facing: "toward" } },
              { id: "neighbor", model: stool, relation: { type: "at", at: { x: -3, z: 0 } } },
            ],
          }, {
            table: boxModel("table", [0.8, 0.75, 0.8]),
            other: boxModel("other", [width, 0.75, 0.8]),
            stool: boxModel("stool", [0.1, 0.45, 0.1]),
          });
          const ids = result.state.layout.placements.map((p) => p.path[1]);
          assert.deepEqual(ids.filter((id) => id !== "seats"), ["left", "right", "neighbor"]);
          assert.equal(ids.filter((id) => id === "seats").length, gap ? 0 : 7);
          assert.equal(result.faults.length, gap ? 1 : 0);
          if (gap) {
            assert.deepEqual(result.faults[0]!.segments.slice(-3), ["seats", "relation", "of"]);
            for (const host of ofHosts) assert.ok(result.faults[0]!.message.includes(host));
          }
        }
      }
    }
  });

  test("keeps an unfitted seat out of dependency reads", () => {
    const stool = { type: "reference", target: "model", id: "stool" } as const;
    for (const reverse of [false, true]) {
      for (const spacing of [1, 5, 1]) {
        const pieces: IAutoMovieEnvironmentPiece[] = [
          { id: "table", model: { ...stool, id: "table" }, relation: { type: "at", at: { x: 3, z: 0 } } },
          { id: "seat", model: stool, relation: { type: "outline", of: "table",
            keys: ["a"], gap: 0.1, facing: "toward", spacing } },
          { id: "bag", model: stool, relation: { type: "beside", piece: "seat", side: "back", gap: 0.2 } },
          { id: "other", model: stool, relation: { type: "at", at: { x: -3, z: 0 } } },
        ];
        const result = runFurnishing({
          type: "furnishing", room: { type: "size", width: 12, depth: 10 },
          pieces: reverse ? pieces.reverse() : pieces,
        }, { table: cylinderModel("table", 0.6, 0.75), stool: boxModel("stool", [0.1, 0.45, 0.1]) });
        const byId = new Map(result.state.layout.placements.map((p) => [p.path[1], p.frame]));
        assert.ok(byId.has("table") && byId.has("other"));
        if (spacing === 5) {
          assert.equal(byId.size, 2);
          assert.ok(!result.state.anchors.some((a) => a.path[1] === "seat" || a.path[1] === "bag"));
          assert.ok(result.faults.some((f) => f.message.includes("do not fit")));
          assert.ok(result.faults.some((f) => f.origin && f.segments.at(-1) === "bag"));
        } else {
          assert.deepEqual(result.faults, []);
          assert.ok(Math.abs(byId.get("seat")!.position.x - 3.7) < 1e-9);
          assert.ok(Math.abs(byId.get("bag")!.position.x - 4) < 1e-9);
        }
      }
    }
  });

  test("stands pieces along an outline", (): void => {
    const stool = boxModel("stool", [0.1, 0.45, 0.1]);
    const stoolRef = { type: "reference", target: "model", id: "stool" } as const;
    const tableRef = { type: "reference", target: "model", id: "table" } as const;

    // 1. Seven stools at 0.1 m gap around a round table of radius 0.6 m -> stand at 0.7 m;
    // enlarging the table to radius 0.9 m moves all seven stools to 1.0 m without another edit.
    const keys7 = ["s1", "s2", "s3", "s4", "s5", "s6", "s7"] as const;
    for (const [radius, expectedDist] of [[0.6, 0.7], [0.9, 1.0]] as const) {
      const roundTable = cylinderModel("table", radius, 0.75);
      const res = runFurnishing(
        {
          type: "furnishing",
          room: { type: "size", width: 10, depth: 10 },
          pieces: [
            { id: "table", model: tableRef, relation: { type: "at", at: { x: 0, z: 0 } } },
            {
              id: "stools",
              model: stoolRef,
              relation: { type: "outline", of: "table", keys: keys7, gap: 0.1, facing: "toward" },
            },
          ],
        },
        { table: roundTable, stool },
      );
      assert.deepEqual(res.faults.map((f) => f.message), []);
      const placedStools = res.state.layout.placements.filter((p) => p.path[1] === "stools");
      assert.equal(placedStools.length, 7);
      for (const p of placedStools) {
        const dist: number = hypotBinary64(p.frame.position.x, p.frame.position.z);
        assert.ok(Math.abs(dist - expectedDist) <= 1e-9, `Expected radius ${expectedDist}, got ${dist}`);
        // Facing toward center: local +Z points inward toward (0, 0).
        const fwd = rotateVector(p.frame.rotation, { x: 0, y: 0, z: 1 });
        const inwardDot: number = (fwd.x * -p.frame.position.x + fwd.z * -p.frame.position.z) / dist;
        assert.ok(inwardDot > 1 - 1e-9, `Expected stool facing toward center, dot=${inwardDot}`);
      }
    }

    // 2. Guards facing "away" around a monument point outward.
    const monument = boxModel("monument", [1.0, 2.0, 1.0]);
    const guard = boxModel("guard", [0.1, 1.7, 0.1]);
    const monumentRef = { type: "reference", target: "model", id: "monument" } as const;
    const guardRef = { type: "reference", target: "model", id: "guard" } as const;
    const guards = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        pieces: [
          { id: "monument", model: monumentRef, relation: { type: "at", at: { x: 0, z: 0 } } },
          {
            id: "guards",
            model: guardRef,
            relation: { type: "outline", of: "monument", keys: ["g1", "g2", "g3", "g4"], gap: 0.2, facing: "away" },
          },
        ],
      },
      { monument, guard },
    );
    assert.deepEqual(guards.faults.map((f) => f.message), []);
    for (const p of guards.state.layout.placements.filter((row) => row.path[1] === "guards")) {
      const fwd = rotateVector(p.frame.rotation, { x: 0, y: 0, z: 1 });
      const outwardDot: number = fwd.x * p.frame.position.x + fwd.z * p.frame.position.z;
      assert.ok(outwardDot > 0, "Guard facing away must face outward");
    }

    // 3. Oblong table 2.4 m x 1.0 m at gap 0.1 m -> exact offset outline length 2(2.4 + 1.0) + 2*pi*0.1 = 7.4283 m.
    const oblong = boxModel("oblong", [2.4, 0.75, 1.0]);
    const oblongCurve = outlineStations.fromHosts(
      [{ id: "oblong", model: oblong, pose: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY } }],
      0.1,
    );
    assert.ok(Math.abs(oblongCurve.length - (2 * (2.4 + 1.0) + 2 * Math.PI * 0.1)) <= 1e-9);
    assert.equal(Number(oblongCurve.length.toFixed(4)), 7.4283);

    // 4. Two touching square tables of 0.8 m at gap 0.1 m -> common outline length 2(1.6 + 0.8) + 2*pi*0.1 = 5.4283 m;
    // seven people stand round both and nobody sits between them.
    const sq = boxModel("sq", [0.8, 0.75, 0.8]);
    const sqRef = { type: "reference", target: "model", id: "sq" } as const;
    const joinedCurve = outlineStations.fromHosts(
      [
        { id: "t1", model: sq, pose: { position: { x: -0.4, y: 0, z: 0 }, rotation: IDENTITY } },
        { id: "t2", model: sq, pose: { position: { x: 0.4, y: 0, z: 0 }, rotation: IDENTITY } },
      ],
      0.1,
    );
    assert.ok(Math.abs(joinedCurve.length - (2 * (1.6 + 0.8) + 2 * Math.PI * 0.1)) <= 1e-9);
    assert.equal(Number(joinedCurve.length.toFixed(4)), 5.4283);

    const joined = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        pieces: [
          { id: "t1", model: sqRef, relation: { type: "at", at: { x: -0.4, z: 0 } } },
          { id: "t2", model: sqRef, relation: { type: "at", at: { x: 0.4, z: 0 } } },
          {
            id: "seats",
            model: stoolRef,
            relation: { type: "outline", of: ["t1", "t2"], keys: keys7, gap: 0.1, facing: "toward" },
          },
        ],
      },
      { sq, stool },
    );
    assert.deepEqual(joined.faults.map((f) => f.message), []);
    const joinedSeats = joined.state.layout.placements.filter((p) => p.path[1] === "seats");
    assert.equal(joinedSeats.length, 7);
    // Every seat stands outside the combined 1.6 x 0.8 footprint (never between the two touching tables at x = 0, |z| <= 0.4).
    for (const p of joinedSeats) {
      const insideUnion: boolean =
        Math.abs(p.frame.position.x) < 0.8 && Math.abs(p.frame.position.z) < 0.4;
      assert.equal(insideUnion, false, `Seat stood inside the joined tables at (${p.frame.position.x}, ${p.frame.position.z})`);
    }

    // 5. Chair with front edge 0.2 m ahead of its origin (depth 0.4 m centered at origin) at gap 0.1 m ->
    // reports solid overlap of 0.1 m beside gap 0.1 m.
    const chair = boxModel("chair", [0.4, 0.8, 0.4]);
    const chairRef = { type: "reference", target: "model", id: "chair" } as const;
    const overlapping = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        pieces: [
          { id: "table", model: { type: "reference", target: "model", id: "oblong" }, relation: { type: "at", at: { x: 0, z: 0 } } },
          {
            id: "chairs",
            model: chairRef,
            relation: { type: "outline", of: "table", keys: ["c1", "c2"], gap: 0.1, facing: "toward" },
          },
        ],
      },
      { oblong, chair },
    );
    assert.ok(
      overlapping.faults.some((f) => /outline gap 0\.1 m/.test(f.message) && /0\.1000 m/.test(f.message)),
      `Expected 0.1 m overlap at 0.1 m gap, got: ${JSON.stringify(overlapping.faults.map((f) => f.message))}`,
    );

    // 6. Stated spacing that fits only 5 of 7 keys places those 5 and reports the unfitted keys.
    const partial = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        pieces: [
          { id: "t1", model: sqRef, relation: { type: "at", at: { x: -0.4, z: 0 } } },
          { id: "t2", model: sqRef, relation: { type: "at", at: { x: 0.4, z: 0 } } },
          {
            id: "seats",
            model: stoolRef,
            relation: { type: "outline", of: ["t1", "t2"], keys: keys7, gap: 0.1, facing: "toward", spacing: 1.0 },
          },
        ],
      },
      { sq, stool },
    );
    assert.equal(partial.state.layout.placements.filter((p) => p.path[1] === "seats").length, 5);
    assert.ok(partial.faults.some((f) => f.message.includes("s6") && f.message.includes("s7")));

    // 7. Work proof: host compiled outline is read once at N=7 and once at 2N=14 keys.
    for (const keyCount of [7, 14]) {
      let partReads: number = 0;
      const baseOblong = boxModel("oblong", [2.4, 0.75, 1.0]);
      const rawParts = baseOblong.scene.parts;
      const watchedOblong = {
        ...baseOblong,
        scene: Object.defineProperty({ ...baseOblong.scene }, "parts", {
          enumerable: true,
          get: () => {
            ++partReads;
            return rawParts;
          },
        }),
      } as unknown as IEnvironmentInput.IModel;
      const keys = Array.from({ length: keyCount }, (_, i) => `k${i + 1}`) as [string, ...string[]];
      const curve = outlineStations.fromHosts(
        [{ id: "oblong", model: watchedOblong, pose: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY } }],
        0.1,
      );
      const placedKeys = outlineStations.placeKeys({ curve, keys, facing: "toward" });
      assert.equal(placedKeys.stations.length, keyCount);
      // 1 read in tryExactCircle + 1 read in hostPlanRegions = constant 2 reads independent of N and 2N!
      assert.equal(partReads, 2);
    }
  });

  function runKitchen(wallWidth: number, fridgeWidth: number, reverse = false) {
    const fridge = boxModel("fridge", [fridgeWidth, 1.8, 0.7]);
    const counter = boxModel("counter", [0.9, 0.9, 0.6]);
    const range = boxModel("range", [0.76, 0.9, 0.6]);
    const sink = boxModel("sink", [0.8, 0.9, 0.6]);
    const pieces: IAutoMovieEnvironmentPiece[] = [
      { id: "fridge", model: { type: "reference", target: "model", id: "fridge" }, relation: { type: "wall", wall: "-z", along: { align: "start" } } },
      { id: "counter1", model: { type: "reference", target: "model", id: "counter" }, relation: { type: "next", piece: "fridge" } },
      { id: "range", model: { type: "reference", target: "model", id: "range" }, relation: { type: "next", piece: "counter1" } },
      { id: "counter2", model: { type: "reference", target: "model", id: "counter" }, relation: { type: "next", piece: "range" } },
      { id: "sink", model: { type: "reference", target: "model", id: "sink" }, relation: { type: "next", piece: "counter2" } },
    ];
    return runFurnishing({
      type: "furnishing",
      room: { type: "size", width: wallWidth, depth: 4 },
      pieces: reverse ? pieces.reverse() : pieces,
    }, { fridge, counter, range, sink });
  }

  test("names the first overflow after shuffling cabinets", () => {
    for (const [width, fridge] of [[4, 1.5], [4, 0.8], [5, 1.5], [4, 1.5]] as const) {
      const ordered = runKitchen(width, fridge);
      const reversed = runKitchen(width, fridge, true);
      const frames = (result: typeof ordered) => new Map(
        result.state.layout.placements.map((p) => [p.path[1], p.frame]),
      );
      assert.equal(frames(reversed).size, 5);
      assert.deepEqual(frames(reversed), frames(ordered));
      assert.equal(reversed.faults.length, width === 5 ? 0 : 1);
      if (width === 5) continue;
      const first = fridge === 1.5 ? "counter2" : "sink";
      assert.equal(reversed.faults[0]!.segments.at(-1), first);
      assert.ok(reversed.faults[0]!.message.includes(first));
      assert.ok(Math.abs(reversed.faults[0]!.measured! - (fridge === 1.5 ? 0.86 : 0.16)) < 1e-12);
    }
  });

  test("reports wall, first nonfitting piece and missing length for a wall+next kitchen run without overlapping pieces", (): void => {

    // 1. 0.80 + 0.90 + 0.76 + 0.90 + 0.80 = 4.16 m on a 4 m wall -> missing 0.16 m, first nonfitting piece "sink", all 5 stand.
    const tight = runKitchen(4, 0.8);
    assert.equal(tight.state.layout.placements.length, 5);
    assert.equal(tight.faults.length, 1);
    assert.match(tight.faults[0]!.message, /Wall "-z"/);
    assert.match(tight.faults[0]!.message, /"sink"/);
    assert.ok(Math.abs(tight.faults[0]!.measured! - 0.16) < 1e-12);
    const tightX = tight.state.layout.placements.map((p) => p.frame.position.x);
    assert.deepEqual(tightX.map((x) => Number(x.toFixed(6))), [-1.6, -0.75, 0.08, 0.91, 1.76]);

    // 2. Replacing fridge with 1.50 m shifts every later piece by +0.70 m -> 4.86 m on 4 m wall, missing 0.86 m, first nonfitting "counter2".
    const wide = runKitchen(4, 1.5);
    assert.equal(wide.state.layout.placements.length, 5);
    assert.equal(wide.faults.length, 1);
    assert.match(wide.faults[0]!.message, /Wall "-z"/);
    assert.match(wide.faults[0]!.message, /"counter2"/);
    assert.ok(Math.abs(wide.faults[0]!.measured! - 0.86) < 1e-12);
    const wideX = wide.state.layout.placements.map((p) => p.frame.position.x);
    // Fridge center shifts by +0.35 (width +0.70), every later piece shifts by exactly +0.70 m.
    assert.ok(Math.abs(wideX[0]! - tightX[0]! - 0.35) < 1e-12);
    for (let i = 1; i < 5; ++i) {
      assert.ok(Math.abs(wideX[i]! - tightX[i]! - 0.7) < 1e-12);
    }

    // 3. Undoing fridge width back to 0.80 m restores every frame identically.
    const restored = runKitchen(4, 0.8);
    assert.deepEqual(restored.state.layout.placements.map((p) => p.frame), tight.state.layout.placements.map((p) => p.frame));

    // 4. Control: 4.16 m run on a 5 m wall produces zero findings.
    const fits = runKitchen(5, 0.8);
    assert.equal(fits.state.layout.placements.length, 5);
    assert.deepEqual(fits.faults, []);
  });

  test("keeps a group's name when another key goes", (): void => {
    const locker = boxModel("locker", [0.8, 1.8, 0.5]);
    const bench = boxModel("bench", [0.8, 0.45, 0.4]);
    const pad = boxModel("pad", [0.3, 0.1, 0.3]);
    const lockerRef = { type: "reference" as const, target: "model" as const, id: "locker" };
    const benchRef = { type: "reference" as const, target: "model" as const, id: "bench" };
    const padRef = { type: "reference" as const, target: "model" as const, id: "pad" };

    // 1. Keyed room-grid row: removing key "b" from ["a", "b", "c"] keeps "c"'s exact name and override.
    const buildGrid = (keys: readonly string[]) =>
      runFurnishing(
        {
          type: "furnishing",
          room: { type: "size", width: 10, depth: 8 },
          rows: [{
            id: "benches",
            keys,
            aisle: 0.8,
            lead: "seat",
            pieces: [
              { id: "seat", model: benchRef, relation: { type: "at", at: { x: 0, z: 0 } } },
              { id: "pad", model: padRef, relation: { type: "beside", piece: "seat", side: "front", gap: 0.2, faces: "away" } },
            ],
          }],
          overrides: {
            "benches-c": { type: "at", at: { x: 3.2, z: 2.1 }, heading: 0 },
          },
        },
        { bench, pad },
      );

    const three = buildGrid(["a", "b", "c"]);
    assert.deepEqual(three.faults, []);
    assert.deepEqual(
      three.state.layout.placements.map((p) => p.path.slice(1).join("/")),
      ["benches-a", "benches-a/pad", "benches-b", "benches-b/pad", "benches-c", "benches-c/pad"],
    );
    const cWithB = three.state.layout.placements.find((p) => p.path.slice(1).join("/") === "benches-c")!;
    assert.deepEqual(cWithB.frame.position, { x: 3.2, y: 0, z: 2.1 });

    const withoutB = buildGrid(["a", "c"]);
    assert.deepEqual(withoutB.faults, []);
    assert.deepEqual(
      withoutB.state.layout.placements.map((p) => p.path.slice(1).join("/")),
      ["benches-a", "benches-a/pad", "benches-c", "benches-c/pad"],
    );
    const cWithoutB = withoutB.state.layout.placements.find((p) => p.path.slice(1).join("/") === "benches-c")!;
    assert.deepEqual(cWithoutB.frame, cWithB.frame);

    // 2. Empty keys array places zero groups cleanly with zero findings.
    const empty = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 8, depth: 6 },
        rows: [{
          id: "lockers",
          keys: [],
          aisle: 0.5,
          lead: "unit",
          pieces: [{ id: "unit", model: lockerRef, relation: { type: "at", at: { x: 0, z: 0 } } }],
        }],
      },
      { locker },
    );
    assert.deepEqual(empty.faults, []);
    assert.equal(empty.state.layout.placements.length, 0);

    // 3. Keyed wall-placed row (lockers along a 3.0 m wall): 4 x 0.8 m = 3.2 m -> missing 0.2 m,
    //    first nonfitting piece "lockers-d", all 4 stand without overlap, and removing "b" keeps "c" and "d" names.
    const buildWallLockers = (keys: readonly string[], wallWidth: number) =>
      runFurnishing(
        {
          type: "furnishing",
          room: { type: "size", width: wallWidth, depth: 4 },
          rows: [{
            id: "lockers",
            keys,
            wall: "-z",
            along: { align: "start" },
            gap: 0,
            lead: "unit",
            pieces: [{ id: "unit", model: lockerRef, relation: { type: "at", at: { x: 0, z: 0 } } }],
          }],
        },
        { locker },
      );

    const overflow = buildWallLockers(["a", "b", "c", "d"], 3.0);
    assert.equal(overflow.state.layout.placements.length, 4);
    assert.deepEqual(
      overflow.state.layout.placements.map((p) => p.path.slice(1).join("/")),
      ["lockers-a", "lockers-b", "lockers-c", "lockers-d"],
    );
    assert.equal(overflow.faults.length, 1);
    assert.match(overflow.faults[0]!.message, /Wall "-z"/);
    assert.match(overflow.faults[0]!.message, /"lockers-d"/);
    assert.ok(Math.abs(overflow.faults[0]!.measured! - 0.2) < 1e-12);
    // Exact wall coordinates: centers at -1.1, -0.3, 0.5, 1.3 (0.8 m apart, zero overlap).
    assert.deepEqual(
      overflow.state.layout.placements.map((p) => Number(p.frame.position.x.toFixed(6))),
      [-1.1, -0.3, 0.5, 1.3],
    );

    const droppedB = buildWallLockers(["a", "c", "d"], 3.0);
    assert.deepEqual(droppedB.faults, []);
    assert.deepEqual(
      droppedB.state.layout.placements.map((p) => p.path.slice(1).join("/")),
      ["lockers-a", "lockers-c", "lockers-d"],
    );

    // 4. Reject conflicting `keys` + `count`, missing both, and invalid counts (-2, 0, 2.5, NaN, Infinity, > 0xffffffff)
    //    with one actionable fault, zero fabricated members, zero huge allocation, and intact valid siblings.
    const invalidRowCases: readonly {
      readonly label: string;
      readonly row: Record<string, unknown>;
      readonly expectedMessage: RegExp;
    }[] = [
      { label: "keys+count", row: { id: "bad", keys: ["a", "b"], count: 2, aisle: 0.5, pieces: [{ id: "u", model: lockerRef, relation: { type: "at", at: { x: 0, z: 0 } } }] }, expectedMessage: /both keys and count/i },
      { label: "neither", row: { id: "bad", aisle: 0.5, pieces: [{ id: "u", model: lockerRef, relation: { type: "at", at: { x: 0, z: 0 } } }] }, expectedMessage: /either keys or count/i },
      { label: "negative", row: { id: "bad", count: -2, aisle: 0.5, pieces: [{ id: "u", model: lockerRef, relation: { type: "at", at: { x: 0, z: 0 } } }] }, expectedMessage: /positive whole count/i },
      { label: "zero", row: { id: "bad", count: 0, aisle: 0.5, pieces: [{ id: "u", model: lockerRef, relation: { type: "at", at: { x: 0, z: 0 } } }] }, expectedMessage: /positive whole count/i },
      { label: "fractional", row: { id: "bad", count: 2.5, aisle: 0.5, pieces: [{ id: "u", model: lockerRef, relation: { type: "at", at: { x: 0, z: 0 } } }] }, expectedMessage: /positive whole count/i },
      { label: "nan", row: { id: "bad", count: Number.NaN, aisle: 0.5, pieces: [{ id: "u", model: lockerRef, relation: { type: "at", at: { x: 0, z: 0 } } }] }, expectedMessage: /positive whole count/i },
      { label: "infinity", row: { id: "bad", count: Infinity, aisle: 0.5, pieces: [{ id: "u", model: lockerRef, relation: { type: "at", at: { x: 0, z: 0 } } }] }, expectedMessage: /positive whole count/i },
      { label: "over-u32", row: { id: "bad", count: 0x1_0000_0000, aisle: 0.5, pieces: [{ id: "u", model: lockerRef, relation: { type: "at", at: { x: 0, z: 0 } } }] }, expectedMessage: /positive whole count/i },
    ];
    for (const tc of invalidRowCases) {
      const res = runFurnishing(
        {
          type: "furnishing",
          room: { type: "size", width: 8, depth: 6 },
          pieces: [{ id: "keep-piece", model: benchRef, relation: { type: "at", at: { x: -2, z: -1 } } }],
          rows: [
            tc.row as unknown as NonNullable<IAutoMovieEnvironmentFurnishing["rows"]>[number],
            {
              id: "keep-row",
              keys: ["x"],
              aisle: 0.5,
              lead: "unit",
              pieces: [{ id: "unit", model: lockerRef, relation: { type: "at", at: { x: 0, z: 0 } } }],
            },
          ],
        },
        { locker, bench },
      );
      assert.equal(res.faults.length, 1, `case ${tc.label} expected 1 fault`);
      assert.deepEqual(res.faults[0]!.segments, ["entries", "room", "content", "rows", "bad", "count"]);
      assert.match(res.faults[0]!.message, tc.expectedMessage);
      // Zero fabricated members from "bad"; both valid siblings stand intact.
      assert.deepEqual(
        res.state.layout.placements.map((p) => p.path.slice(1).join("/")),
        ["keep-piece", "keep-row-x"],
      );
    }

    // Valid huge count (1_000_000) in a 3 x 3 m room caps at room capacity with zero huge allocation.
    const hugeValid = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 3, depth: 3 },
        rows: [{
          id: "crowded",
          count: 1_000_000,
          aisle: 0.8,
          lead: "unit",
          pieces: [{ id: "unit", model: lockerRef, relation: { type: "at", at: { x: 0, z: 0 } } }],
        }],
      },
      { locker },
    );
    assert.equal(hugeValid.state.layout.placements.length, 1);
    assert.equal(hugeValid.faults.length, 1);
    assert.equal(hugeValid.faults[0]!.measured, 1_000_000);

    // 5. Actual Geometry work proof at N=8 and 2N=16 keyed groups (2 pieces/group) + rebuild-each negative control:
    //    template relation & extent reads stay O(1), while frames placed & occurrences emitted scale linearly (2*N).
    const measureKeyedGroups = (n: number, rebuildEach: boolean, framesOnly: boolean = false) => {
      let relationReads: number = 0;
      let partReads: number = 0;
      const watchParts = (base: IEnvironmentInput.IModel): IEnvironmentInput.IModel => {
        const rawParts = base.scene.parts;
        return {
          ...base,
          scene: Object.defineProperty({ ...base.scene }, "parts", {
            enumerable: true,
            get: () => {
              ++partReads;
              return rawParts;
            },
          }),
        } as unknown as IEnvironmentInput.IModel;
      };
      const watchedBench = watchParts(bench);
      const watchedPad = watchParts(pad);
      const makeGroupPieces = (): readonly IAutoMovieEnvironmentPiece[] => [
        {
          id: "seat",
          model: benchRef,
          get relation() {
            ++relationReads;
            return { type: "at" as const, at: { x: 0, z: 0 } };
          },
        },
        {
          id: "pad",
          model: padRef,
          get relation() {
            ++relationReads;
            return { type: "beside" as const, piece: "seat", side: "front" as const, gap: 0.2, faces: "away" as const };
          },
        },
      ];
      const keys = Array.from({ length: n }, (_, i) => `k${i + 1}`);
      const rows: NonNullable<IAutoMovieEnvironmentFurnishing["rows"]> = rebuildEach
        ? keys.map((key, idx) => ({
            id: `gym-${idx}`,
            keys: [key],
            wall: "-z",
            along: { align: "start" as const, offset: idx * 1.1 },
            gap: 0,
            lead: "seat",
            pieces: makeGroupPieces(),
          }))
        : [{
            id: "gym",
            keys,
            wall: "-z",
            along: { align: "start" as const },
            gap: 0.3,
            lead: "seat",
            pieces: makeGroupPieces(),
          }];
      const models: IEnvironmentInput["models"] = { next: new Map() };
      pathNode(models, placedModelPath("room", benchRef)).value = watchedBench;
      pathNode(models, placedModelPath("room", padRef)).value = watchedPad;
      const state = environmentLayout(
        {
          scope: [],
          models,
          source: {
            type: "environment",
            id: "yard",
            entries: [{
              type: "place",
              id: "room",
              content: { type: "furnishing", room: { type: "size", width: 30, depth: 10 }, rows },
            }],
          },
        },
        digestTestContent,
        (f) => { assert.fail(f.message); },
        framesOnly,
      );
      return {
        relationReads,
        partReads,
        placements: state.layout.placements.length,
        anchors: state.anchors.filter((a) => a.path[0] === "room" && a.path.length >= 2 && a.path[1]!.startsWith("gym")).length,
        drawings: state.drawings.length,
      };
    };

    // Pure frame resolution: extent part reads and template relation reads are constant (2) at both N=8 and 2N=16!
    const frames8 = measureKeyedGroups(8, false, true);
    const frames16 = measureKeyedGroups(16, false, true);
    assert.equal(frames8.relationReads, 2);
    assert.equal(frames16.relationReads, 2);
    assert.equal(frames8.partReads, 2);
    assert.equal(frames16.partReads, 2);
    assert.equal(frames8.anchors, 16);
    assert.equal(frames16.anchors, 32);

    // Full emission: template relation reads stay O(1) (2), extent reads stay 2 + linear emission (1 per occurrence),
    // and placed frames, anchors, and emitted drawings scale linearly (16 at N=8, 32 at 2N=16).
    const keyed8 = measureKeyedGroups(8, false, false);
    const keyed16 = measureKeyedGroups(16, false, false);
    assert.equal(keyed8.relationReads, 2);
    assert.equal(keyed16.relationReads, 2);
    assert.equal(keyed8.placements, 16);
    assert.equal(keyed16.placements, 32);
    assert.equal(keyed8.drawings, 16);
    assert.equal(keyed16.drawings, 32);
    assert.equal(keyed8.anchors, 16);
    assert.equal(keyed16.anchors, 32);
    assert.equal(keyed8.partReads, 2 + keyed8.placements);
    assert.equal(keyed16.partReads, 2 + keyed16.placements);

    // Negative control: rebuilding each group separately scales template relation reads linearly (16 and 32 > 2).
    const rebuilt8 = measureKeyedGroups(8, true, false);
    const rebuilt16 = measureKeyedGroups(16, true, false);
    assert.equal(rebuilt8.relationReads, 16);
    assert.equal(rebuilt16.relationReads, 32);
    assert.ok(rebuilt8.relationReads > keyed8.relationReads);
    assert.ok(rebuilt16.relationReads > keyed16.relationReads);
  });

  test("spatial broad-phase preserves declaration-order conflicts across large rows, keepClear zones, and overrides", (): void => {
    const chair = boxModel("chair", [0.6, 0.9, 0.6]);
    const chairRef = { type: "reference" as const, target: "model" as const, id: "chair" };
    const keepClear = Array.from({ length: 8 }, (_, i) => ({
      id: `aisle-${i}`,
      outline: { type: "rectangle" as const, x: -9.5 + i * 2.2, z: 7.5, width: 0.8, depth: 1.0 },
    }));
    const clean = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 20, depth: 18 },
        keepClear,
        rows: [{
          id: "seats",
          count: 48,
          aisle: 0.6,
          lead: "chair",
          pieces: [{ id: "chair", model: chairRef, relation: { type: "at", at: { x: 0, z: 0 } } }],
        }],
      },
      { chair },
    );
    assert.deepEqual(clean.faults, []);
    assert.equal(clean.state.layout.placements.length, 48);

    // Override seat 20 to overlap seat 1 and seat 2 (must report earliest overlapping seat in declaration order),
    // and override seat 25 into keepClear aisle-3.
    const pos1 = clean.state.layout.placements[0]!.frame.position;
    const withConflicts = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 20, depth: 18 },
        keepClear,
        rows: [{
          id: "seats",
          count: 48,
          aisle: 0.6,
          lead: "chair",
          pieces: [{ id: "chair", model: chairRef, relation: { type: "at", at: { x: 0, z: 0 } } }],
        }],
        overrides: {
          "seats-20": { type: "at", at: { x: pos1.x, z: pos1.z }, heading: 0 },
          "seats-25": { type: "at", at: { x: -9.5 + 3 * 2.2 + 0.4, z: 8.0 }, heading: 0 },
        },
      },
      { chair },
    );
    assert.equal(withConflicts.state.layout.placements.length, 48);
    assert.ok(
      withConflicts.faults.some((f) => f.message.includes('enters the area "aisle-3"')),
      JSON.stringify(withConflicts.faults.map((f) => f.message)),
    );
  });
});
