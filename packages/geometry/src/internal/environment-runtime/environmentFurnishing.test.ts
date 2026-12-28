import type {
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPiece,
  IAutoMovieModelPlace,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { pathNode } from "../path-tree/pathNode";
import { digestTestContent } from "../test/model/digestTestContent";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentLayout } from "./environmentLayout";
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
});
