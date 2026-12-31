import { nclose } from "@automovie/config";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigLooseSheet,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import type { IModelSource } from "./IModelSource";
import { modelRig } from "./modelRig";

const upright = { x: 0, y: 0, z: 0, w: 1 };
const still = { position: { x: 0, y: 0, z: 0 }, rotation: upright };
const COUNT: number = 12;
const WALL: number = 0.002;

/** One place of a wall by its row and its number around, `share` of the way in from the outer surface. */
type Place = (row: number, index: number, share: number) => IAutoMovieVector3;

/** A knitted cap: half an ellipsoid of revolution, closed above. */
const cap: Place = (row, index, share) => {
  const [rise, turn] = [row * Math.PI / 8, 2 * Math.PI * index / COUNT];
  const size: number = 1 - share * WALL / 0.09;
  return {
    x: 0.09 * size * Math.cos(rise) * Math.cos(turn), y: 0.13 * size * Math.sin(rise), z: 0.09 * size * Math.cos(rise) * Math.sin(turn),
  };
};

/** The oval sleeve of a bag: open at both ends and twice as wide as deep. */
const sleeve: Place = (row, index, share) => {
  const turn: number = 2 * Math.PI * index / COUNT;
  return { x: (0.2 - share * WALL) * Math.cos(turn), y: 0.1 * row, z: (0.1 - share * WALL) * Math.sin(turn) };
};

/** A model of one limp wall, a part for each of its solids, held at a contact on its first row. */
function wallOf(rows: number, place: Place): IModelSource {
  const cells = Array.from({ length: rows * COUNT }, (_, cell) => {
    const [row, index] = [Math.floor(cell / COUNT), cell % COUNT];
    const part: string = JSON.stringify(["wall", cell]);
    const points: IAutoMovieVector3[] = [0, 1].flatMap((up) => [0, 1].flatMap((on) => [0, 1].map((share) =>
      place(row + up, (index + on) % COUNT, share))));
    const solid: IAutoMoviePhysicalShape = { kind: "hull", id: part, material: "wool", points, transform: still };
    return { cell, part, solid };
  });
  const hem: IAutoMovieVector3 = place(0, 0, 0);
  const all = <Value>(read: (cell: (typeof cells)[number]) => Value): Record<string, Value> =>
    Object.fromEntries(cells.map((one) => [one.part, read(one)]));
  return modelSource({
    affordances: [{
      id: "hem", extent: null, surface: { type: "point" }, frame: { translation: hem, rotation: upright, scale: { x: 1, y: 1, z: 1 } },
    }],
    contacts: [{ id: "hem", part: cells[0]!.part, point: hem, normal: { x: 0, y: 1, z: 0 } }],
    features: cells.map(({ cell, part }) => ({
      partId: part, source: { path: ["wall"], feature: cell }, cells: [cell], frame: { translation: { x: 0, y: 0, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } },
    })),
    fixedParts: cells.map(({ part }) => part),
    masses: all(() => 0.08 / cells.length),
    moments: all(({ solid }) => ({
      mass: 0.08 / cells.length, centerOfMass: (solid as Extract<IAutoMoviePhysicalShape, { kind: "hull" }>).points[0]!,
      inertia: { x: 1e-6, y: 1e-6, z: 1e-6 }, inertiaRotation: upright,
    })),
    solids: all(({ solid }) => [solid]),
    yields: all(() => ({ type: "sheet", along: "y", held: ["hem"], source: "test", fabric: { bending: 1e-3, warp: 100, weft: 100, shear: 40 } })),
  });
}

function sheetOf(source: IModelSource): IAutoMovieRigLooseSheet {
  const result = modelRig(source);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  // No width of a hold tells how hard a joined wall pulls.
  const [estimate, ...warnings] = result.warnings ?? [];
  assert.ok(estimate && typeof estimate.value === "number" && estimate.value > 0 && estimate.value < Infinity);
  assert.deepEqual([estimate.producer, estimate.severity, estimate.kind, estimate.segments], [
    "AutoMoviePhysicsSheetMechanics.cellLength", "warning", "undecided", ["yields", JSON.stringify(["wall", 0])],
  ]);
  assert.deepEqual(warnings.map(({ kind, segments, value }) => [kind, segments, value]), [
    ["undecided", ["yields", JSON.stringify(["wall", 0])], null],
  ]);
  const [sheet, ...others] = result.value.loose ?? [];
  assert.ok(sheet?.type === "sheet" && others.length === 0);
  return sheet;
}

/** How often each edge is used, by the numbers of its two ends. */
function edgesOf({ triangles }: IAutoMovieRigLooseSheet): ReadonlyMap<string, number> {
  const edges: Map<string, number> = new Map();
  for (let first: number = 0; first < triangles.length; first += 3)
    for (const [from, to] of [[0, 1], [1, 2], [2, 0]] as const) {
      const ends: number[] = [triangles[first + from]!, triangles[first + to]!].sort((a, b) => a - b);
      edges.set(ends.join(), (edges.get(ends.join()) ?? 0) + 1);
    }
  return edges;
}

const at = ({ rest }: IAutoMovieRigLooseSheet, point: number): readonly number[] => [...rest.slice(3 * point, 3 * point + 3)];

describe("A limp part of several solids", (): void => {
  test("a motion bound on a joined sleeve covers seam edges without a measured breadth", () => {
    const wall = wallOf(2, sleeve);
    const accuracy = { traction: 20, compliance: 0.02, tangentVariation: 6, nodalError: 0.0001 };
    const made = modelRig({
      ...wall,
      yields: Object.fromEntries(Object.entries(wall.yields).map(([id, give]) => {
        assert.ok(give.type === "sheet");
        return [id, { ...give, accuracy }];
      })),
    });
    if (!made.success) assert.fail(JSON.stringify(made.errors));
    assert.deepEqual(made.warnings ?? [], []);
    const [sheet, ...others] = made.value.loose ?? [];
    assert.ok(sheet?.type === "sheet" && others.length === 0);
    assert.equal(sheet.parts?.length, 2 * COUNT);
    // A panel is 0.1 m tall and no wider than a chord of the enclosing circle.
    const width = 0.4 * Math.sin(Math.PI / COUNT);
    const limit = Math.sqrt(0.1 * width) / 200;
    let longest = 0;
    for (const [edge, uses] of edgesOf(sheet)) {
      const [a, b] = edge.split(",").map((id) => at(sheet, Number(id)));
      if (uses === 1) assert.ok([0, 0.2].some((end) => Math.abs(a![1]! - end) <= WALL));
      longest = Math.max(longest, Math.hypot(...a!.map((value, axis) => value - b![axis]!)));
    }
    assert.ok(longest > 0 && 0.0001 + longest * longest <= limit);
  });

  test("is one sheet of its whole mass, at rest in the form in which it is drawn", (): void => {
    for (const [rows, place, mouths] of [[4, cap, [0]], [2, sleeve, [0, 0.2]]] as const) {
      const sheet = sheetOf(wallOf(rows, place));
      assert.equal(sheet.id, "wall");
      assert.equal(sheet.parts?.length, rows * COUNT);
      assert.equal(sheet.flat, undefined);
      let area: number = 0;
      for (let first: number = 0; first < sheet.triangles.length; first += 3) {
        const [a, b, c] = [0, 1, 2].map((corner) => at(sheet, sheet.triangles[first + corner]!));
        const [u, v] = [b!, c!].map((end) => end.map((value, axis) => value - a![axis]!));
        area += Math.hypot(u![1]! * v![2]! - u![2]! * v![1]!, u![2]! * v![0]! - u![0]! * v![2]!, u![0]! * v![1]! - u![1]! * v![0]!) / 2;
      }
      // The quotient and the sum of the areas round, for each triangle once.
      assert.ok(nclose(area * sheet.density, 0.08, sheet.triangles.length * Number.EPSILON));
      // Its only borders are its mouths, so no two of its solids part.
      const borders: readonly number[] = [...edgesOf(sheet)].flatMap(([key, times]) => times === 1 ? key.split(",").map(Number) : []);
      assert.ok(borders.length > 0);
      for (const point of borders)
        assert.ok(mouths.some((mouth) => Math.abs(at(sheet, point)[1]! - mouth) <= WALL));
    }
  });

  test("keeps each of its points within its wall, so its folds rest as they are drawn", (): void => {
    const sheet = sheetOf(wallOf(4, cap));
    for (let point: number = 0; point < sheet.rest.length / 3; ++point) {
      const [x, y, z] = at(sheet, point) as [number, number, number];
      const size: number = Math.sqrt((x * x + z * z) / 0.09 ** 2 + (y / 0.13) ** 2);
      // The middle of a flat cell lies in from the ellipsoid by the two halves of its angles.
      assert.ok(size <= 1 + WALL / 0.09 && size >= Math.cos(Math.PI / 16) * Math.cos(Math.PI / COUNT) - 2 * WALL / 0.09);
    }
  });
});
