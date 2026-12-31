import { nclose } from "@automovie/config";
import { AutoMovieGeometrySheetMeshOperations } from "@automovie/geometry";
import type { IAutoMovieGarmentCut, IAutoMovieGarmentDeclaration, IAutoMovieGarmentFabric, IAutoMovieGarmentTopology } from "@automovie/interface";
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";

const garmentRig = AutoMovieKinematicsRigMaking.garment;
const layPieces = AutoMovieGeometrySheetMeshOperations.layPieces;

/** A bag 0.3 m wide and 0.2 m deep, open at one side, sewn from two alike panels. */
const bag: IAutoMovieGarmentDeclaration = {
  type: "garment", id: "bag", name: "bag", density: 0.3, spacing: 0.06,
  pieces: (["front", "back"] as const).map((id) => ({
    id,
    grain: { x: 0, y: 1 },
    placement: { translation: { x: 0, y: 0, z: 0 }, turn: { y: 0 } },
    runs: [
      { id: "mouth", from: { x: 0.15, y: 0 }, allowance: 0, opening: "mouth" },
      { id: "left", from: { x: -0.15, y: 0 }, allowance: 0 },
      { id: "floor", from: { x: -0.15, y: -0.2 }, allowance: 0 },
      { id: "right", from: { x: 0.15, y: -0.2 }, allowance: 0 },
    ],
  })),
  seams: [["left", "right"], ["floor", "floor"], ["right", "left"]].map(([a, b]) => ({
    id: a!,
    a: [{ panel: "front", edge: a!, from: 0, to: 1 }],
    b: [{ panel: "back", edge: b!, from: 1, to: 0 }],
  })),
};

/** Unit squares side by side in their own charts, in the rows 4 k to 4 k + 3, counterclockwise from the corner at the origin. */
function squares(count: number, sewn: Partial<Record<number, number>>, overlays?: IAutoMovieGarmentTopology["overlays"]): Parameters<typeof layPieces>[0] {
  const rows: readonly number[] = Array.from({ length: 4 * count }, (_, row) => row);
  return {
    flat: rows.map((row) => ({ x: Number(row % 4 === 1 || row % 4 === 2), y: Number(row % 4 > 1) })),
    panels: rows.map((row) => `piece ${Math.floor(row / 4)}`),
    particles: rows.map((row) => sewn[row] ?? row),
    ...(overlays && { overlays }),
  };
}

describe("The rig of a garment that nobody wears", (): void => {
  const hide: IAutoMovieGarmentFabric = { id: "hide", density: 0.8, thickness: 0.001, warp: 20000, weft: 15000, shear: 5000, bending: 0.001, damping: 0.05, friction: 0 };
  let cut: IAutoMovieGarmentCut;
  let mixed: IAutoMovieGarmentCut;
  beforeAll((): void => {
    const compiler = new AutoMovieCompiler();
    const cutOf = (garment: IAutoMovieGarmentDeclaration): IAutoMovieGarmentCut => {
      const made = compiler.model.product(garment, { type: "cut" });
      if (!made.success) assert.fail(JSON.stringify(made.errors));
      return made.value;
    };
    try {
      cut = cutOf(bag);
      mixed = cutOf({
        ...bag, id: "mixed",
        pieces: bag.pieces.map((piece) => (piece.id === "back" ? { ...piece, fabric: hide } : piece)),
      });
    } finally {
      compiler.close();
    }
  });

  test("is one sheet that lies folded over its seams with all of them shut, and keeps its flat cloth and its mass", (): void => {
    const { success, value: rig, warnings } = garmentRig("bag", cut);
    assert.ok(success && rig);
    const [sheet] = rig.loose!;
    assert.ok(sheet?.type === "sheet");
    // One point for each particle, so nothing has to hold a seam.
    assert.equal(sheet.rest.length, 3 * cut.topology!.masses.length);
    const along = (axis: number): readonly number[] => Array.from({ length: sheet.rest.length / 3 }, (_, point) => sheet.rest[3 * point + axis]!);
    const span = (axis: number): number => Math.max(...along(axis)) - Math.min(...along(axis));
    assert.ok(nclose(span(0), 0.3, 1e-9) && nclose(span(2), 0.2, 1e-9) && span(1) <= sheet.thickness + 1e-12);
    assert.ok(nclose(sheet.density, 0.3, 0.000001));
    // Only the omitted cloth thickness and bending are warned. No seam is open.
    assert.deepEqual(warnings!.map(({ kind }) => kind), ["missing", "missing"]);
  });

  test("gives a piece of another cloth the weight and the stiffness of that", (): void => {
    const { value: rig } = garmentRig("mixed", mixed);
    const [sheet] = rig!.loose!;
    assert.ok(sheet?.type === "sheet");
    assert.ok(nclose(sheet.density, 0.3, 0.000001));
    assert.deepEqual(rig!.materials!.map(({ id }) => id), [sheet.material, "hide"]);
    // Splitting chords shared by the sewn panels appends triangles after both pieces.
    const { indices, panels } = mixed.topology!;
    const back: number[] = [];
    for (let first: number = 0; first < indices.length; first += 3)
      if (panels[indices[first]!] === "back") back.push(first / 3);
    assert.equal(back.length, sheet.triangles.length / 6);
    assert.deepEqual(sheet.panels!.flatMap(({ from, count }) => Array.from({ length: count }, (_, k) => from + k)), back);
    for (const run of sheet.panels!)
      assert.deepEqual(
        [run.material, run.density, run.thickness, run.stretch, run.across, run.shear, run.bend, run.retardation],
        ["hide", 0.8, 0.001, 20000, 15000, 5000, 0.001, 0.05],
      );
  });

  test("rests a pressed fold at its angle, on the edges that no seam has joined to a point", (): void => {
    const topology: IAutoMovieGarmentTopology = cut.topology!;
    const [a, b] = topology.indices;
    const { value: rig } = garmentRig("bag", {
      ...cut,
      topology: { ...topology, folds: [{ id: "crease", degrees: -120, edges: [[a!, b!], [a!, a!]] }] },
    });
    const [sheet] = rig!.loose!;
    assert.ok(sheet?.type === "sheet");
    assert.deepEqual(sheet.folds, [{ degrees: -120, edges: sheet.triangles.slice(0, 2) }]);
  });

  test("weighs the solids that lie on it", (): void => {
    const garment: IAutoMovieGarmentCut = {
      ...cut,
      topology: { ...cut.topology!, sites: [{
        type: "face", id: "corner", side: "outer", normal: "z", weights: [1, 0, 0], along: [1, 0],
        particles: [0, 1, 2].map((corner) => cut.topology!.particles[cut.topology!.indices[corner]!]!) as [number, number, number],
      }] },
      solids: [{ id: "stud", site: "corner", mass: 0.002, radius: 0.003, line: [{ x: 0, y: 0, z: 0 }, { x: 0.01, y: 0, z: 0 }], forms: [{
        geometry: { type: "primitive", shape: { type: "sphere", radius: 0.003 } },
        transform: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
      }] }],
    };
    const { value: rig } = garmentRig("bag", garment);
    const [sheet] = rig!.loose!;
    assert.ok(sheet?.type === "sheet");
    assert.deepEqual(sheet.carries!.map(({ mass, reach, points }) => [mass, reach, points.length]), [[0.002, 0.003, 1]]);
    assert.equal(rig!.sites![0]!.surface.type, "line");
  });

  test("assumes nothing of a cloth that the garment states", (): void => {
    const { value: rig, warnings } = garmentRig("bag", { ...cut, fabric: hide });
    const [sheet] = rig!.loose!;
    assert.ok(sheet?.type === "sheet");
    assert.deepEqual([sheet.material, sheet.stretch, sheet.bend], ["hide", 20000, 0.001]);
    assert.deepEqual((warnings ?? []).filter(({ kind }) => kind === "missing"), []);
  });

  test("is refused where its pieces are not sewn", (): void => {
    const { success, value } = garmentRig("bag", { ...cut, density: null, topology: null });
    assert.deepEqual([success, value], [false, null]);
  });

  test("forwards range errors when areal density is not positive while still returning the rig", (): void => {
    const result = garmentRig("bag", { ...cut, density: -0.3 });
    assert.equal(result.success, false);
    assert.ok(result.value !== null);
    assert.deepEqual(
      result.errors.map(({ kind, severity, segments }) => [kind, severity, segments]),
      [["range", "error", ["density"]]],
    );
  });
});

describe("Pieces that are laid on each other", (): void => {
  const at = (positions: ArrayLike<number>, row: number): readonly number[] => [0, 1, 2].map((axis) => positions[3 * row + axis]!);

  test("fold over the seam, so that both lie on the same side of it with their inner sides together", (): void => {
    // The right side of the first is sewn to the left side of the second, corner to corner.
    const { positions, gap } = layPieces(squares(2, { 4: 1, 7: 2 }), 0.01);
    assert.ok(nclose(gap.distance, 0, 1e-12));
    // The far side of the second comes to lie under the far side of the first.
    for (const [far, near] of [[5, 0], [6, 3]] as const) {
      const [a, b] = [at(positions, far), at(positions, near)];
      assert.ok(nclose(a[0]!, b[0]!, 1e-12) && nclose(a[2]!, b[2]!, 1e-12) && nclose(b[1]! - a[1]!, 0.01, 1e-12));
    }
  });

  test("lie on the face onto which they are sewn, and are not turned over", (): void => {
    for (const [side, height] of [["outer", 0.005], ["inner", -0.005]] as const) {
      const { positions } = layPieces(squares(2, {}, [{ id: "patch", side, above: [4, 5], below: [0, 1] }]), 0.01);
      assert.ok(at(positions, 6).every((value, axis) => nclose(value, at(positions, 2)[axis]! + (axis === 1 ? height : 0), 1e-12)));
    }
  });

  test("lie beside each other where nothing joins them", (): void => {
    const { positions } = layPieces(squares(2, {}), 0.01);
    assert.ok(at(positions, 4)[0]! > at(positions, 1)[0]!);
  });

  test("tell how far a seam is open that rigid pieces cannot close", (): void => {
    // A piece whose left side is sewn to its own right side, as in a sleeve.
    assert.deepEqual(layPieces(squares(1, { 1: 0, 2: 3 }), 0.01).gap, { distance: 1, piece: "piece 0" });
  });
});
