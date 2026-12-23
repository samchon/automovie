import type { IWallOpeningBounds } from "./IWallOpeningBounds";
import type {
  IAutoMovieBuildWall,
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieResult,
  IAutoMovieTessellation,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { WALL_CELL_SIDES } from "./WALL_CELL_SIDES";
import { buildWallOverlaps } from "./buildWallOverlaps";
import { pushCellFace } from "./pushCellFace";

/**
 * Build a rectangular wall cut at every opening edge.
 *
 * An edge within the wall's weld distance of a wall end or an earlier edge takes
 * its place, because a mesh of that size welds the two. Floating noise from
 * touching openings or an opening at a wall end therefore neither creates a
 * zero-width column nor an overlap. Coordinates outside the wall or a genuinely
 * positive gap remain distinct, and overlapping openings are still refused.
 */
export function buildWall(
  props: IAutoMovieBuildWall.IProps,
): IAutoMovieResult<IAutoMovieMesh, IAutoMovieGeometryError, null> {
  for (const dimension of ["width", "height", "depth"] as const) {
    const value: number = props[dimension];
    if (value <= 0)
      return refuse(dimension, value, `wall ${dimension} must be > 0`, "Use a positive wall dimension.");
  }
  const near: number = weldDistance(
    Math.max(props.width, props.height, props.depth),
  );
  for (const dimension of ["width", "height", "depth"] as const) {
    const separate: boolean = props[dimension] > near;
    if (!separate)
      return refuse(
        dimension,
        props[dimension],
        `wall ${dimension} must exceed the mesh weld distance ${near} of its largest dimension`,
        "Use wall dimensions a mesh of this size can keep apart.",
      );
  }
  const xs: number[] = [0, props.width];
  const ys: number[] = [0, props.height];
  const ids: Set<string> = new Set();
  const openings: IWallOpeningBounds[] = [];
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
      if (value <= 0)
        return refuse(
          `${path}.${dimension}`,
          value,
          `wall opening[${index}] ${dimension} must be > 0`,
          "Use a positive opening dimension.",
        );
    }
    const x: number = cut(xs, opening.x);
    const y: number = cut(ys, opening.y);
    const maxX: number = cut(xs, opening.x + opening.width);
    const maxY: number = cut(ys, opening.y + opening.height);
    const inside: boolean =
      x >= 0 && y >= 0 && maxX <= props.width && maxY <= props.height;
    if (!inside)
      return refuse(
        path,
        opening,
        `wall opening "${opening.id}" must stay inside the wall`,
        "Move or resize the opening so the rectangle stays inside the wall.",
      );
    if (maxX <= x)
      return refuse(
        `${path}.width`,
        opening.width,
        `wall opening[${index}] width must exceed the wall's mesh weld distance ${near}`,
        "Use an opening width a mesh of this wall can keep apart.",
      );
    if (maxY <= y)
      return refuse(
        `${path}.height`,
        opening.height,
        `wall opening[${index}] height must exceed the wall's mesh weld distance ${near}`,
        "Use an opening height a mesh of this wall can keep apart.",
      );
    openings.push({ id: opening.id, x, y, maxX, maxY });
  }
  for (let left: number = 0; left < openings.length; ++left)
    for (let right: number = left + 1; right < openings.length; ++right)
      if (buildWallOverlaps(openings[left]!, openings[right]!))
        return refuse(
          `openings[${right}]`,
          props.openings[right],
          `wall openings "${props.openings[left]!.id}" and "${props.openings[right]!.id}" overlap`,
          "Separate the openings or combine them into one rectangle.",
        );

  xs.sort((a: number, b: number): number => a - b);
  ys.sort((a: number, b: number): number => a - b);
  const columns: number = xs.length - 1;
  const rows: number = ys.length - 1;
  const standing: boolean[] = [];
  for (let x: number = 0; x < columns; ++x) {
    const centerX: number = xs[x]! + xs[x + 1]!;
    for (let y: number = 0; y < rows; ++y) {
      const centerY: number = ys[y]! + ys[y + 1]!;
      standing.push(
        openings.every(
          ({ x: minX, maxX: limitX, y: minY, maxY: limitY }: IWallOpeningBounds): boolean =>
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
          `wall openings meet at (${xs[x]!}, ${ys[y]!}) and pinch the wall to a line`,
          "Separate the corners or let the openings share a full edge.",
        );
    }

  const xPositions: number[] = xs.map(
    (at: number): number => at - props.width / 2,
  );
  const yPositions: number[] = ys.map(
    (at: number): number => at - props.height / 2,
  );
  const halfDepth: number = props.depth / 2;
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

  /** The cut a mesh of this wall welds the edge to, or a new cut. */
  function cut(cuts: number[], edge: number): number {
    const known: number | undefined = cuts.find(
      (at: number): boolean => Math.abs(at - edge) <= near,
    );
    if (known !== undefined) return known;
    cuts.push(edge);
    return edge;
  }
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
