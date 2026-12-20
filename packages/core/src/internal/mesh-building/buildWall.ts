import { AutoMovieGeometryMeshWeldGrid } from "@automovie/geometry";
import type {
  IAutoMovieBuildWall,
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieResult,
  IAutoMovieTessellation,
} from "@automovie/interface";

import type { IWallOpeningBounds } from "./IWallOpeningBounds";
import { WALL_CELL_SIDES } from "./WALL_CELL_SIDES";
import { buildWallOverlaps } from "./buildWallOverlaps";
import { pushCellFace } from "./pushCellFace";
import { sortedCuts } from "./sortedCuts";

/** Canonical opening bounds on the shared mesh weld lattice, in cells. */
interface IWallOpeningCells {
  readonly opening: IWallOpeningBounds;
  readonly x: number;
  readonly y: number;
  readonly maxX: number;
  readonly maxY: number;
}

/**
 * Build a rectangular wall whose boundaries and opening edges are canonical
 * cells of the shared mesh weld lattice.
 *
 * A cut coordinate is `Math.round(local * AutoMovieGeometryMeshWeldGrid)`, the
 * same identity operation `weldMeshCorners` applies to output positions. Two
 * authored edges that round to one cell are one edge, so floating noise from
 * touching openings or an opening at a wall end neither creates a zero-width
 * column nor a sub-cell overlap. Coordinates outside the wall or a genuinely
 * positive gap remain distinct, and overlapping openings are still refused.
 */
export function buildWall(
  props: IAutoMovieBuildWall.IProps,
): IAutoMovieResult<IAutoMovieMesh, IAutoMovieGeometryError, null> {
  for (const dimension of ["width", "height", "depth"] as const) {
    const value: number = props[dimension];
    if (!Number.isFinite(value))
      return refuse(
        dimension,
        value,
        `wall ${dimension} must be finite`,
        "Use a finite positive wall dimension.",
      );
    if (value <= 0)
      return refuse(dimension, value, `wall ${dimension} must be > 0`, "Use a positive wall dimension.");
  }
  const widthCells: number | null = latticeCells(props.width);
  const heightCells: number | null = latticeCells(props.height);
  const depthCells: number | null = latticeCells(props.depth);
  for (const [dimension, cells, value] of [
    ["width", widthCells, props.width],
    ["height", heightCells, props.height],
    ["depth", depthCells, props.depth],
  ] as const)
    if (cells === null)
      return refuse(
        dimension,
        value,
        `wall ${dimension} must span a safe number of mesh weld cells`,
        "Use a positive wall dimension representable on the mesh weld grid.",
      );
    else if (cells < 1)
      return refuse(
        dimension,
        value,
        `wall ${dimension} must span at least one mesh weld cell`,
        "Use a positive wall dimension representable on the mesh weld grid.",
      );
  const ids: Set<string> = new Set();
  const openings: IWallOpeningCells[] = [];
  for (const [index, opening] of props.openings.entries()) {
    const path: string = `openings[${index}]`;
    if (opening.id.trim().length === 0)
      return refuse(
        `${path}.id`,
        opening.id,
        "wall opening id must not be blank",
        "Give the wall opening a non-blank id.",
      );
    if (ids.has(opening.id))
      return refuse(
        `${path}.id`,
        opening.id,
        `wall opening id "${opening.id}" must be unique`,
        "Give each wall opening a distinct id.",
      );
    ids.add(opening.id);
    for (const dimension of ["width", "height"] as const) {
      const value: number = opening[dimension];
      if (!Number.isFinite(value))
        return refuse(
          `${path}.${dimension}`,
          value,
          `wall opening[${index}] ${dimension} must be finite`,
          "Use a finite positive opening dimension.",
        );
      if (value <= 0)
        return refuse(
          `${path}.${dimension}`,
          value,
          `wall opening[${index}] ${dimension} must be > 0`,
          "Use a positive opening dimension.",
        );
    }
    if (!Number.isFinite(opening.x) || !Number.isFinite(opening.y))
      return refuse(
        path,
        opening,
        `wall opening "${opening.id}" must have finite coordinates`,
        "Move the opening to finite wall-local coordinates.",
      );
    const maxX: number = opening.x + opening.width;
    const maxY: number = opening.y + opening.height;
    const x: number | null = latticeCells(opening.x);
    const y: number | null = latticeCells(opening.y);
    const maxXCells: number | null = latticeCells(maxX);
    const maxYCells: number | null = latticeCells(maxY);
    if (x === null || y === null || maxXCells === null || maxYCells === null)
      return refuse(
        path,
        opening,
        `wall opening "${opening.id}" must lie on safe mesh weld cells`,
        "Use opening coordinates and dimensions representable on the mesh weld grid.",
      );
    const canonicalX: number = x;
    const canonicalY: number = y;
    const canonicalMaxX: number = maxXCells;
    const canonicalMaxY: number = maxYCells;
    if (
      canonicalX < 0 ||
      canonicalY < 0 ||
      canonicalMaxX > widthCells! ||
      canonicalMaxY > heightCells!
    )
      return refuse(
        path,
        opening,
        `wall opening "${opening.id}" must stay inside the wall`,
        "Move or resize the opening so the rectangle stays inside the wall.",
      );
    if (canonicalMaxX <= canonicalX)
      return refuse(
        `${path}.width`,
        opening.width,
        `wall opening[${index}] width must span at least one mesh weld cell`,
        "Use an opening width representable on the mesh weld grid.",
      );
    if (canonicalMaxY <= canonicalY)
      return refuse(
        `${path}.height`,
        opening.height,
        `wall opening[${index}] height must span at least one mesh weld cell`,
        "Use an opening height representable on the mesh weld grid.",
      );
    openings.push({
      opening: {
        id: opening.id,
        x: canonicalX,
        y: canonicalY,
        maxX: canonicalMaxX,
        maxY: canonicalMaxY,
      },
      x: canonicalX,
      y: canonicalY,
      maxX: canonicalMaxX,
      maxY: canonicalMaxY,
    });
  }
  for (let left: number = 0; left < openings.length; ++left)
    for (let right: number = left + 1; right < openings.length; ++right)
      if (buildWallOverlaps(openings[left]!.opening, openings[right]!.opening))
        return refuse(
          `openings[${right}]`,
          props.openings[right],
          `wall openings "${props.openings[left]!.id}" and "${props.openings[right]!.id}" overlap`,
          "Separate the openings or combine them into one rectangle.",
        );

  const xs: number[] = sortedCuts(
    widthCells!,
    openings.flatMap(({ x, maxX }): number[] => [x, maxX]),
  );
  const ys: number[] = sortedCuts(
    heightCells!,
    openings.flatMap(({ y, maxY }): number[] => [y, maxY]),
  );
  const columns: number = xs.length - 1;
  const rows: number = ys.length - 1;
  const standing: boolean[] = [];
  for (let x: number = 0; x < columns; ++x) {
    const centerX: number = xs[x]! + xs[x + 1]!;
    for (let y: number = 0; y < rows; ++y) {
      const centerY: number = ys[y]! + ys[y + 1]!;
      standing.push(
        openings.every(
          ({ x: minX, maxX: limitX, y: minY, maxY: limitY }: IWallOpeningCells): boolean =>
            centerX <= 2 * minX ||
            centerX >= 2 * limitX ||
            centerY <= 2 * minY ||
            centerY >= 2 * limitY,
        ),
      );
    }
  }
  function stands(x: number, y: number): boolean {
    return (
      x >= 0 && y >= 0 && x < columns && y < rows && standing[x * rows + y]!
    );
  }
  if (standing.some((cell: boolean): boolean => cell) === false)
    return refuse("openings", props.openings, "wall openings remove the entire wall", "Leave some standing wall area around the openings.");
  for (let x: number = 1; x < columns; ++x)
    for (let y: number = 1; y < rows; ++y) {
      const lowerLeft: boolean = stands(x - 1, y - 1);
      const lowerRight: boolean = stands(x, y - 1);
      const upperLeft: boolean = stands(x - 1, y);
      const upperRight: boolean = stands(x, y);
      if (
        (lowerLeft && upperRight && !lowerRight && !upperLeft) ||
        (lowerRight && upperLeft && !lowerLeft && !upperRight)
      )
        return refuse(
          "openings",
          props.openings,
          `wall openings meet at (${xs[x]! / AutoMovieGeometryMeshWeldGrid}, ${ys[y]! / AutoMovieGeometryMeshWeldGrid}) and pinch the wall to a line`,
          "Separate the corners or let the openings share a full edge.",
        );
    }

  const xPositions: number[] = xs.map(
    (cell: number): number =>
      (cell - widthCells! / 2) / AutoMovieGeometryMeshWeldGrid,
  );
  const yPositions: number[] = ys.map(
    (cell: number): number =>
      (cell - heightCells! / 2) / AutoMovieGeometryMeshWeldGrid,
  );
  const halfDepth: number = depthCells! / (2 * AutoMovieGeometryMeshWeldGrid);
  const target: IAutoMovieTessellation = {
    positions: [],
    normals: [],
    indices: [],
  };
  for (let x: number = 0; x < columns; ++x)
    for (let y: number = 0; y < rows; ++y) {
      if (stands(x, y) === false) continue;
      const min: readonly [number, number, number] = [
        xPositions[x]!,
        yPositions[y]!,
        -halfDepth,
      ];
      const max: readonly [number, number, number] = [
        xPositions[x + 1]!,
        yPositions[y + 1]!,
        halfDepth,
      ];
      for (const [axis, outward, alongX, alongY] of WALL_CELL_SIDES)
        if (stands(x + alongX, y + alongY) === false)
          pushCellFace(target, min, max, axis, outward);
      pushCellFace(target, min, max, 2, 1);
      pushCellFace(target, min, max, 2, -1);
    }
  return {
    success: true,
    value: {
      positions: target.positions,
      normals: target.normals,
      uvs: null,
      indices: target.indices,
      skin: null,
    },
  };

  function refuse(
    path: string,
    value: unknown,
    reason: string,
    fix: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
    return {
      success: false,
      value: null,
      errors: [
        {
          domain: "geometry",
          kind: "construction",
          severity: "error",
          path: `wall.${path}`,
          value,
          expected: "An admissible rectangular wall and opening layout.",
          reason,
          fix,
        },
      ],
    };
  }
}

/**
 * The shared weld lattice cell of a local coordinate, or null when the cell
 * index leaves the exact integer range.
 */
function latticeCells(value: number): number | null {
  const cells: number = Math.round(value * AutoMovieGeometryMeshWeldGrid);
  return Number.isSafeInteger(cells) ? cells : null;
}
