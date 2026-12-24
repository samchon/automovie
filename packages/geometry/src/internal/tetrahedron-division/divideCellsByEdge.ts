import type { IAutoMovieVector3 } from "@automovie/interface";

import { distance } from "../vectors/vector3/distance";
import { CELL_CUT_BOUNDS } from "./CELL_CUT_BOUNDS";
import { CELL_CUT_HEIGHT } from "./CELL_CUT_HEIGHT";
import { CellMesh } from "./CellMesh";
import type { ICellCutPlanes } from "./ICellCutPlanes";
import type { IDivideCells } from "./IDivideCells";
import { carryEdgeEnd } from "./carryEdgeEnd";
import { findSectionBound } from "./findSectionBound";
import { layCellCutPlanes } from "./layCellCutPlanes";
import { listCellCutFaces } from "./listCellCutFaces";
import { readLeastHeight } from "./readLeastHeight";
import { traceCellSection } from "./traceCellSection";

/**
 * Divide tetrahedra along the surface that an edge sweeps through them within one step.
 *
 * All is laid out in the shape that the matter has at the end of the step. The edge of the begin is carried there with the matter, so what
 * lies between both is the way of the edge in the axes of the matter, and the weights of a new point hold in the rest shape as well.
 *
 * Each point gets its height over the surface and over the four bounds of the area that was swept: the edge at the end and at the begin, and
 * the ways of its two ends. In a cell these heights are linear, so a height of 0 is a flat cut through it. Where the surface goes through a
 * cell and only a part of it was swept, the bound divides the cell first. Then the surface divides the cells within
 * the bounds. Each time all sides whose ends lie on both sides are divided, in all cells around them, so no cell is left with a place that its
 * neighbour does not have (the marching of a level set, Doi and Koide 1991, by divided sides in the place of a table).
 *
 * A point of the last front that lies on the edge at the begin lies on the surface and on that bound by definition, so both cuts join in it.
 */
export function divideCellsByEdge(props: IDivideCells): IDivideCells.IDivided {
  const { cells, rest, before, after } = props;
  // The answer must not hang on which end is named first, so their places give the order.
  const [a, b]: readonly [IAutoMovieVector3, IAutoMovieVector3] = props.edge.to;
  const edge: IDivideCells["edge"] = (a.x - b.x || a.y - b.y || a.z - b.z) <= 0
    ? props.edge
    : { from: [props.edge.from[1], props.edge.from[0]], to: [b, a] };
  const known: number = rest.length / 3;
  const mesh: CellMesh = new CellMesh(props, known);
  let size: number = distance(edge.to[0], edge.to[1]);
  for (const point of cells)
    for (let axis: number = 0; axis < 3; ++axis)
    size = Math.max(size, Math.abs(after[3 * point + axis]!));
  for (const { x, y, z } of edge.to)
    size =
    Math.max(size, Math.abs(x), Math.abs(y), Math.abs(z));
  const near: number = ROUNDING * size;
  const from: readonly [IAutoMovieVector3, IAutoMovieVector3] | null =
    cells.length === 0
      ? null
      : [carryEdgeEnd(props, edge.from[0]), carryEdgeEnd(props, edge.from[1])];
  const planes: ICellCutPlanes | null = from &&
    layCellCutPlanes(from, edge.to, near);
  if (from === null || planes === null)
    return give(new Uint32Array(0), mesh.front, 0);

  const { surface, end, begin, sides, inward } = planes;
  /** Metres by which the ends of the edge at the begin lie beside the surface. */
  let spread: number = Math.max(
    ...from.map(({ x, y, z }) => Math.abs(surface[0]! * x + surface[1]! * y + surface[2]! * z - surface[3]!)),
  );
  for (let point: number = 0; point < known; ++point)
    for (const plane of [surface, end, begin, ...sides])
      mesh.heights.push(readHeight(plane, after[3 * point]!, after[3 * point + 1]!, after[3 * point + 2]!));
  for (const point of new Set(props.front)) {
    if (!liesOnBegin(point)) continue;
    spread =
      Math.max(spread, Math.abs(mesh.heights[5 * point + CELL_CUT_HEIGHT.Surface]!));
    mesh.heights[5 * point + CELL_CUT_HEIGHT.Surface] = 0;
    mesh.heights[5 * point + CELL_CUT_HEIGHT.Begin] = 0;
  }

  const section: number[] = [];
  for (;;) {
    const bounds: Map<number, Set<number>> = new Map();
    for (let cell: number = 0; 4 * cell < mesh.cells.length; ++cell) {
      if (traceCellSection(mesh, cell, section) < 3) continue;
      const bound: "in" | "out" | number = findSectionBound(section, inward);
      if (typeof bound === "string") continue;
      const own: Set<number> | undefined = bounds.get(bound);
      if (own === undefined) bounds.set(bound, new Set([cell]));
      else own.add(cell);
    }
    // One bound at a time, the first one first, because its points give the surface anew.
    const bound: number | undefined = CELL_CUT_BOUNDS.find((one) =>
      bounds.has(one),
    );
    if (bound === undefined) break;
    for (const made of divideAlong(bound, bounds.get(bound)!)) {
      if (bound !== CELL_CUT_HEIGHT.End) continue;
      const [x, y, z]: readonly [number, number, number] = placeOf(made);
      mesh.heights[5 * made +
        CELL_CUT_HEIGHT.Surface] =
        readHeight(surface, x, y, z);
    }
  }
  const swept: Set<number> = new Set();
  for (let cell: number = 0; 4 * cell < mesh.cells.length; ++cell)
    if (
      traceCellSection(mesh, cell, section) >= 3 &&
      findSectionBound(section, inward) === "in"
    )
      swept.add(cell);
  divideAlong(CELL_CUT_HEIGHT.Surface, swept);
  const { cut, front } = listCellCutFaces(mesh, inward);
  return give(cut, front, spread);

  function readHeight(
    plane: Float64Array,
    x: number,
    y: number,
    z: number,
  ): number {
    const height: number = plane[0]! * x + plane[1]! * y + plane[2]! * z -
      plane[3]!;
    return Math.abs(height) <= near ? 0 : height;
  }
  /** Whether a point lies on the edge at the begin of the step. */
  function liesOnBegin(point: number): boolean {
    const [{ x, y, z }, { x: tx, y: ty, z: tz }] = edge.from;
    const [ex, ey, ez]: readonly [number, number, number] = [
      tx - x,
      ty - y,
      tz - z,
    ];
    const [px, py, pz]: readonly [number, number, number] = [
      before[3 * point]! - x,
      before[3 * point + 1]! - y,
      before[3 * point + 2]! - z,
    ];
    const square: number = ex * ex + ey * ey + ez * ez;
    const share: number = square > 0
      ? Math.max(0, Math.min(1, (px * ex + py * ey + pz * ez) / square))
      : 0;
    return Math.sqrt((px - share * ex) ** 2 + (py - share * ey) ** 2 + (pz - share * ez) ** 2) <=
      near;
  }
  /** Place of a new point at the end of the step. */
  function placeOf(point: number): readonly [number, number, number] {
    return [0, 1, 2].map((axis) =>
      mesh.origins[point - known]!.reduce(
        (sum, [origin, weight]) => sum + weight * after[3 * origin + axis]!,
        0,
      ),
    ) as [number, number, number];
  }
  /** Divide each side of some cells where a height goes through 0, in the order of the numbers of its ends. Returns the new points. */
  function divideAlong(
    height: number,
    some: ReadonlySet<number>,
  ): readonly number[] {
    const found: Map<string, readonly [number, number]> = new Map();
    for (const cell of some)
      for (let one: number = 4 * cell; one < 4 * cell + 4; ++one)
        for (let other: number = one + 1; other < 4 * cell + 4; ++other) {
          const a: number = Math.min(mesh.cells[one]!, mesh.cells[other]!), b: number = Math.max(mesh.cells[one]!, mesh.cells[other]!);
          if (mesh.heights[5 * a +
            height]! * mesh.heights[5 * b +
            height]! < 0)
            found.set(`${a}/${b}`, [a, b]);
        }
    return [...found.values()].sort(([a, b], [c, d]) => a - c || b - d).map((
      [a, b],
    ) => {
      const high: number = mesh.heights[5 * a + height]!;
      const made: number = mesh.divide(a, b, high / (high - mesh.heights[5 * b + height]!));
      // What rounding leaves beside a bound would make a cell without a height.
      for (let k: number = 0; k < 5; ++k)
        if (
        Math.abs(mesh.heights[5 * made + k]!) <= near
      )
        mesh.heights[5 * made + k] = 0;
      mesh.heights[5 * made + height] = 0;
      return made;
    });
  }
  function give(
    cut: Uint32Array,
    front: readonly (readonly number[])[],
    spread: number,
  ): IDivideCells.IDivided {
    const origins: Uint32Array = new Uint32Array(4 * mesh.origins.length);
    const weights: Float64Array = new Float64Array(4 * mesh.origins.length);
    for (const [made, own] of mesh.origins.entries())
      for (let k: number = 0; k < 4; ++k) {
        const one: readonly [number, number] | undefined = own[k];
        origins[4 * made + k] = one === undefined ? own[0]![0] : one[0];
        weights[4 * made + k] = one === undefined ? 0 : one[1];
      }
    return {
      origins,
      weights,
      cut,
      spread,
      cells: Uint32Array.from(mesh.cells),
      parents: Uint32Array.from(mesh.parents),
      faces: Uint32Array.from(mesh.faces.flat()),
      front: Uint32Array.from(front.flat()),
      height: readLeastHeight(mesh, rest, known),
    };
  }
}

/** Share of the size within which a place lies on a plane or on the edge: rounding with five digits to spare. */
const ROUNDING: number = 1e-11;
