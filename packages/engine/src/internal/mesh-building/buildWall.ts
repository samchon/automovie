import type {
  IAutoMovieBuildWall,
  IAutoMovieMesh,
  IAutoMovieTessellation,
  IAutoMovieWallOpening,
} from "@automovie/interface";

import { positive } from "../geometry-admission/positive";
import type { IWallOpeningBounds } from "./IWallOpeningBounds";
import { WALL_CELL_SIDES } from "./WALL_CELL_SIDES";
import { buildWallOverlaps } from "./buildWallOverlaps";
import { pushCellFace } from "./pushCellFace";
import { sortedCuts } from "./sortedCuts";

export function buildWall(props: IAutoMovieBuildWall.IProps): IAutoMovieMesh {
  positive(props.width, "wall width");
  positive(props.height, "wall height");
  positive(props.depth, "wall depth");
  const ids: Set<string> = new Set();
  const openings: IWallOpeningBounds[] = props.openings.map(
    (opening: IAutoMovieWallOpening, index: number): IWallOpeningBounds => {
      if (ids.has(opening.id))
        throw new Error(`wall opening id "${opening.id}" must be unique`);
      ids.add(opening.id);
      positive(opening.width, `wall opening[${index}] width`);
      positive(opening.height, `wall opening[${index}] height`);
      const maxX: number = opening.x + opening.width;
      const maxY: number = opening.y + opening.height;
      if (
        opening.x < 0 ||
        opening.y < 0 ||
        maxX > props.width ||
        maxY > props.height
      )
        throw new Error(
          `wall opening "${opening.id}" must stay inside the wall`,
        );
      return { id: opening.id, x: opening.x, y: opening.y, maxX, maxY };
    },
  );
  for (let left: number = 0; left < openings.length; ++left)
    for (let right: number = left + 1; right < openings.length; ++right)
      if (buildWallOverlaps(openings[left]!, openings[right]!))
        throw new Error(
          `wall openings "${openings[left]!.id}" and "${openings[right]!.id}" overlap`,
        );

  const xs: number[] = sortedCuts(
    props.width,
    openings.flatMap(({ x, maxX }): number[] => [x, maxX]),
  );
  const ys: number[] = sortedCuts(
    props.height,
    openings.flatMap(({ y, maxY }): number[] => [y, maxY]),
  );
  const columns: number = xs.length - 1;
  const rows: number = ys.length - 1;
  const centerYs: number[] = Array.from(
    { length: rows },
    (_, y): number => (ys[y]! + ys[y + 1]!) / 2,
  );
  const standing: boolean[] = [];
  for (let x: number = 0; x < columns; ++x) {
    const centerX: number = (xs[x]! + xs[x + 1]!) / 2;
    for (let y: number = 0; y < rows; ++y) {
      const centerY: number = centerYs[y]!;
      standing.push(
        openings.every(
          (opening: IWallOpeningBounds): boolean =>
            centerX <= opening.x ||
            centerX >= opening.maxX ||
            centerY <= opening.y ||
            centerY >= opening.maxY,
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
    throw new Error("wall openings remove the entire wall");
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
        throw new Error(
          `wall openings meet at (${xs[x]!}, ${ys[y]!}) and pinch the wall to a line`,
        );
    }

  const halfWidth: number = props.width / 2;
  const halfHeight: number = props.height / 2;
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
        xs[x]! - halfWidth,
        ys[y]! - halfHeight,
        -halfDepth,
      ];
      const max: readonly [number, number, number] = [
        xs[x + 1]! - halfWidth,
        ys[y + 1]! - halfHeight,
        halfDepth,
      ];
      for (const [axis, outward, alongX, alongY] of WALL_CELL_SIDES)
        if (stands(x + alongX, y + alongY) === false)
          pushCellFace(target, min, max, axis, outward);
      pushCellFace(target, min, max, 2, 1);
      pushCellFace(target, min, max, 2, -1);
    }
  return {
    positions: target.positions,
    normals: target.normals,
    uvs: null,
    indices: target.indices,
    skin: null,
  };
}
