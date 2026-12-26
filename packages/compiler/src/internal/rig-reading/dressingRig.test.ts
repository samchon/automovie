import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieDressing, IAutoMovieGarmentCut, IAutoMovieGarmentDeclaration, IAutoMovieGarmentFabric, IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IMadeRig } from "./IMadeRig";
import { dressingRig } from "./dressingRig";

const fabric: IAutoMovieGarmentFabric = {
  id: "sheet", density: 0.2, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0.03,
};

/** A tube 0.2 m high, sewn from two panels 0.3 m wide whose warp runs upright. */
const garment: IAutoMovieGarmentDeclaration = {
  type: "garment", id: "tube", name: "tube", density: fabric.density, spacing: 0.06,
  pieces: (["front", "back"] as const).map((id) => ({
    id,
    grain: { x: 0, y: 3 },
    placement: { translation: { x: 0, y: 0, z: id === "front" ? 0.2 : -0.2 }, turn: { y: id === "front" ? 0 : 180 } },
    runs: [
      { id: "waist", from: { x: 0.15, y: 0 }, allowance: 0, opening: "waist" },
      { id: "left", from: { x: -0.15, y: 0 }, allowance: 0 },
      { id: "hem", from: { x: -0.15, y: -0.2 }, allowance: 0, opening: "hem" },
      { id: "right", from: { x: 0.15, y: -0.2 }, allowance: 0 },
    ],
  })),
  seams: [["left", "right"], ["right", "left"]].map(([a, b]) => ({
    id: a!,
    a: [{ panel: "front", edge: a!, from: 0, to: 1 }],
    b: [{ panel: "back", edge: b!, from: 1, to: 0 }],
  })),
  holds: [{ opening: "waist", level: -0.25 }],
  sites: [
    { type: "socket", id: "mouth", depth: 0.1, at: { type: "opening", opening: "hem" } },
    { type: "ledge", id: "edge", at: { type: "run", piece: "front", run: "hem", from: 0.4, to: 0.6 } },
  ],
};

/** The faces of an upright prism of twelve sides. */
function post(): Pick<IAutoMovieModelProducts.IPolygonModule, "indices" | "positions"> {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const y of [0.7, 1.2])
    for (let side: number = 0; side < 12; ++side)
      positions.push(0.06 * Math.cos((Math.PI * side) / 6), y, -0.06 * Math.sin((Math.PI * side) / 6));
  positions.push(0, 0.7, 0, 0, 1.2, 0);
  for (let side: number = 0; side < 12; ++side) {
    const next: number = (side + 1) % 12;
    indices.push(side, next, next + 12, side, next + 12, side + 12, 24, next, side, 25, side + 12, next + 12);
  }
  return { positions, indices };
}

const dressing: IAutoMovieDressing = {
  type: "dressing", id: "stand", wearer: { type: "surface", ...post(), joints: {} },
  layers: [{ id: "tube", garment, at: { x: 0, y: 1.25, z: 0 }, fabric, clearance: 0.002, stretch: 0.05 }],
};

describe("The rig of a dressing", (): void => {
  let layer: IAutoMovieModelProducts.ILayer;
  beforeAll((): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const layers = compiler.model.product(dressing, { type: "layers" });
      if (!layers.success) assert.fail(JSON.stringify(layers.errors));
      layer = layers.value[0]!;
    } finally {
      compiler.close();
    }
  });

  function rigOf(...layers: readonly IAutoMovieModelProducts.ILayer[]): IMadeRig {
    const result = dressingRig("stand", layers);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value;
  }

  test("is the sewn cloth of each layer with its mass, in the place in which it was fitted", (): void => {
    const [sheet] = rigOf(layer).loose!;
    assert.ok(sheet?.type === "sheet");
    assert.equal(sheet.flat!.length, 2 * sheet.triangles.length);
    let area: number = 0;
    for (let first: number = 0; first < sheet.triangles.length; first += 3) {
      const [ax, ay, bx, by, cx, cy] = [...sheet.flat!.slice(2 * first, 2 * first + 6)] as [number, number, number, number, number, number];
      area += Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / 2;
      // The warp runs along the height of each flat panel.
      assert.deepEqual([...sheet.thread!.slice(first, first + 3)], [0, 1, 0]);
    }
    // 0.2 kg for each square metre of two panels of 0.3 m by 0.2 m.
    assert.ok(nclose(area * sheet.density, 0.2 * 2 * 0.3 * 0.2, 0.00002));
    assert.deepEqual([sheet.fixed, sheet.stretch, sheet.across, sheet.shear, sheet.bend, sheet.retardation], [[], 800, 400, 50, 0.0001, 0.03]);
    const heights = Array.from({ length: sheet.rest.length / 3 }, (_, point) => sheet.rest[3 * point + 1]!);
    assert.ok(nclose(Math.max(...heights), 1, 0.005) && nclose(Math.min(...heights), 0.8, 0.005));
  });

  test("has the named places of the garment on the points that carry them", (): void => {
    const rig = rigOf(layer);
    const [sheet] = rig.loose!;
    assert.ok(sheet?.type === "sheet");
    assert.deepEqual(rig.sites!.map((site) => site.id), ["tube/mouth", "tube/edge"]);
    for (const { on } of rig.sites!) {
      assert.ok(on.type === "loose" && on.id === "tube");
      assert.ok(nclose(on.points.reduce((sum, { weight }) => sum + weight, 0), 1, 0.001));
      const height: number = on.points.reduce((sum, { index, weight }) => sum + weight * sheet.rest[3 * index + 1]!, 0);
      assert.ok(nclose(height, 0.8, 0.005));
    }
    // Something that goes in at the lower opening comes from below, and the edge ends the cloth downwards.
    const mouth = rig.sites![0]!.on;
    assert.ok(mouth.type === "loose");
    const middle = [0, 2].map((axis) => mouth.points.reduce((sum, { index, weight }) => sum + weight * sheet.rest[3 * index + axis]!, 0));
    assert.ok(Math.hypot(...middle) < 0.01);
    const edge = rig.sites![1]!.on;
    assert.ok(edge.type === "loose");
    assert.ok(AutoMovieGeometryQuaternion.rotateVector(edge.rotation!, { x: 0, y: 1, z: 0 }).y < -0.9);
  });

  test("carries a solid on the points of its site and lets a hand take it there", (): void => {
    const solid = { id: "stud", site: "edge", mass: 0.002, radius: 0.003, line: [{ x: -0.004, y: 0, z: 0.003 }, { x: 0.004, y: 0, z: 0.003 }] } as const;
    const form: IAutoMovieGarmentCut.ISolidForm = {
      geometry: { type: "primitive", shape: { type: "sphere", radius: 0.003 } },
      transform: { translation: { x: 0, y: 0, z: 0.003 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    };
    const rig = rigOf({ ...layer, cut: { ...layer.cut, solids: [{ ...solid, forms: [form, form] }] } });
    const [sheet] = rig.loose!;
    assert.ok(sheet?.type === "sheet");
    const [mouth, edge] = rig.sites!;
    assert.ok(edge!.on.type === "loose");
    const { points } = edge!.on;
    // The whole mass lies on its first form.
    assert.deepEqual(sheet.carries, [
      { part: "layer.tube/stud", points, mass: 0.002, reach: 0.003 },
      { part: "layer.tube/stud.1", points, reach: 0.003 },
    ]);
    assert.deepEqual(sheet.parts, ["layer.tube"]);
    assert.deepEqual(edge!.surface, { type: "line", points: solid.line, closed: false, radius: 0.003 });
    assert.deepEqual(mouth!.surface, { type: "point" });
    assert.equal(rigOf(layer).loose!.every((part) => !("carries" in part)), true);
  });

  test("moves a site and its solid to the last shut stop when closures are fastened", (): void => {
    const topology = layer.cut.topology!;
    const baseSite = topology.sites!.find((site) => site.id === "edge")!;
    assert.ok(baseSite.type === "face");
    // Pick a triangle near the waist (y = 0 in flat panel) as the closed stop.
    const topFace: number = Array.from({ length: topology.indices.length / 3 }, (_, f) => 3 * f)
      .find((f) => topology.panels[topology.indices[f]!] === "front" && topology.flat[topology.indices[f]!]!.y > -0.05)!;
    const stopParticles = [0, 1, 2].map((k) => topology.particles[topology.indices[topFace + k]!]!) as [number, number, number];
    const solid = { id: "slider", site: "edge", mass: 0.004, radius: 0.003, line: [{ x: 0, y: 0, z: 0 }, { x: 0.01, y: 0, z: 0 }] } as const;
    const form: IAutoMovieGarmentCut.ISolidForm = {
      geometry: { type: "primitive", shape: { type: "sphere", radius: 0.003 } },
      transform: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    };
    const withStops: IAutoMovieModelProducts.ILayer = {
      ...layer,
      cut: {
        ...layer.cut,
        solids: [{ ...solid, forms: [form] }],
        topology: {
          ...topology,
          sites: topology.sites!.map((site) =>
            site.id === "edge" && site.type === "face"
              ? { ...site, stops: [{ closure: "zip.top", particles: stopParticles, weights: [1 / 3, 1 / 3, 1 / 3], along: baseSite.along }] }
              : site,
          ),
        },
      },
    };
    const heightOf = (rig: IMadeRig): number => {
      const [sheet] = rig.loose!;
      assert.ok(sheet?.type === "sheet");
      const site = rig.sites!.find((one) => one.id === "tube/edge")!;
      assert.ok(site.on.type === "loose");
      assert.deepEqual(sheet.carries![0]!.points, site.on.points);
      return site.on.points.reduce((sum, { index, weight }) => sum + weight * sheet.rest[3 * index + 1]!, 0);
    };
    const open = heightOf(rigOf({ ...withStops, support: { ...withStops.support, fastened: [] } }));
    const closed = heightOf(rigOf({ ...withStops, support: { ...withStops.support, fastened: ["zip.top"] } }));
    assert.ok(closed > open + 0.1, `${closed} not above ${open}`);
  });

  test("lays each layer over all that are inside of it", (): void => {
    const rig = rigOf(layer, { ...layer, id: "coat" }, { ...layer, id: "root" });
    assert.deepEqual(rig.loose!.map((part) => part.type === "sheet" ? [part.id, part.over] : []), [
      ["tube", undefined], ["coat", ["tube"]], ["root#loose", ["tube", "coat"]],
    ]);
    assert.deepEqual(rig.materials, [{ id: "sheet" }]);
  });

  test("carries plain cloth without a loss, and states no damping that nobody measured", (): void => {
    const result = dressingRig("stand", [layer, { ...layer, id: "coat" }]);
    assert.ok(result.success);
    assert.deepEqual(result.warnings ?? [], []);
    assert.ok(result.value.loose!.every((part) => !("damping" in part)));
  });

  test("joins what is sewn onto another piece and what is shut in one point, in the middle of both", (): void => {
    const topology = layer.cut.topology!;
    const { particles } = topology;
    // Two rows that show different particles of the two panels, as a patch or a button would join them.
    const [left, right] = [0, topology.panels.findIndex((panel, row) => panel !== topology.panels[0] && particles[row] !== particles[0])] as const;
    const joined = (extra: Partial<typeof topology>, fastened: readonly string[]) => {
      const [sheet] = rigOf({ ...layer, cut: { ...layer.cut, topology: { ...topology, ...extra } }, support: { ...layer.support, fastened } }).loose!;
      assert.ok(sheet?.type === "sheet");
      return sheet;
    };
    const closures = [{ id: "button", left, right }];
    const open = joined({ closures }, []);
    assert.equal(open.rest.length, 3 * topology.masses.length);
    const placeOf = (row: number): number[] => [0, 1, 2].map((axis) => open.rest[3 * particles[row]! + axis]!);
    const middle: readonly number[] = placeOf(left).map((value, axis) => (value + placeOf(right)[axis]!) / 2);
    const corner = (row: number): number => topology.indices.indexOf(row);
    for (const sheet of [
      joined({ closures }, ["button"]),
      joined({ overlays: [{ id: "patch", side: "outer", above: [left], below: [right] }] }, []),
    ]) {
      assert.equal(sheet.rest.length, open.rest.length - 3);
      const point: number = sheet.triangles[corner(left)]!;
      assert.equal(sheet.triangles[corner(right)], point);
      assert.ok(middle.every((value, axis) => nclose(value, sheet.rest[3 * point + axis]!, 0.000001)));
      assert.deepEqual([sheet.flat, sheet.density], [open.flat, open.density]);
    }
  });

  test("states cloth of several plies in runs of its own, and keeps the mass of the garment", (): void => {
    const topology = layer.cut.topology!;
    const [plain] = rigOf(layer).loose!;
    // The front of three plies, with its share of the mass.
    const plies: readonly number[] = topology.panels.map((panel) => (panel === "front" ? 3 : 1));
    const [sheet] = rigOf({ ...layer, cut: { ...layer.cut, topology: { ...topology, plies } } }).loose!;
    assert.ok(sheet?.type === "sheet" && plain?.type === "sheet");
    const front: readonly number[] = Array.from({ length: topology.indices.length / 3 }, (_, cell) => cell).filter((cell) => topology.panels[topology.indices[3 * cell]!] === "front");
    assert.deepEqual(sheet.panels!.flatMap(({ from, count }) => Array.from({ length: count }, (_, k) => from + k)), front);
    for (const run of sheet.panels!) {
      assert.ok(nclose(run.thickness!, 0.003, 0.000001) && nclose(run.density! / sheet.density, 3, 0.001));
      assert.deepEqual([run.stretch, run.across, run.shear], [2400, 1200, 150]);
      assert.ok(nclose(run.bend!, 0.0009, 0.0000001));
    }
    // Both pieces are alike, so the same mass lies on twice as much cloth as before.
    assert.ok(nclose(sheet.density / plain.density, 1 / 2, 0.001));
    assert.equal(plain.panels, undefined);
  });

  test("names what one sheet does not carry, and leaves out pieces that are not sewn with an error", (): void => {
    const shut = dressingRig("stand", [{ ...layer, support: { ...layer.support, fastened: ["zipper"] } }]);
    assert.ok(shut.success);
    assert.deepEqual(shut.warnings?.map(({ severity, value }) => [severity, value]), [["warning", "tube"]]);
    const cut = dressingRig("stand", [{ ...layer, id: "loose", cut: { ...layer.cut, topology: null } }, layer]);
    assert.ok(!cut.success);
    assert.deepEqual(cut.errors.map(({ kind, segments }) => [kind, segments]), [["missing", ["layers", 0, "garment"]]]);
    assert.deepEqual(cut.value, rigOf(layer));
  });
});
