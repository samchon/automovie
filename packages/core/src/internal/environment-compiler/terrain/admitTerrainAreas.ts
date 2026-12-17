import type {
  IAutoMovieHeightRule,
  IAutoMoviePlanarPoint,
} from "@automovie/interface";

import { polygonInside } from "../../planar-outline/polygonInside";
import { polygonsOverlap } from "../../planar-outline/polygonsOverlap";
import { segmentsTouch } from "../../planar-outline/segmentsTouch";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { ITerrainArea } from "./ITerrainArea";
import type { ITerrainPathPiece } from "./ITerrainPathPiece";
import type { ITerrainPlaced } from "./ITerrainPlaced";
import type { ITerrainRoute } from "./ITerrainRoute";
import { endTerrainRouteInside } from "./endTerrainRouteInside";
import { overlapTerrainAreas } from "./overlapTerrainAreas";

/**
 * Check that a terrain's areas leave ground that can be walked.
 *
 * - What cuts the ground lies strictly inside the parcel and apart, so every edge
 *   has ground or a floor on its other side.
 * - Regions lie inside the parcel, share no more than a border, and hold a cut
 *   whole or not at all.
 * - Paths lie inside the parcel and cross no cut. One may end in a cut, as at the
 *   door of the building that stands there.
 *
 * @param extent The parcel.
 * @param cuts The holes, the open pads and the waters.
 * @param regions The regions.
 * @param routes The paths.
 * @param report Takes the findings.
 */
export function admitTerrainAreas(
  extent: IAutoMovieHeightRule.IExtent,
  cuts: readonly ITerrainPlaced[],
  regions: readonly ITerrainPlaced[],
  routes: readonly ITerrainRoute[],
  report: (finding: IEnvironmentFinding) => void,
): boolean {
  const right: number = extent.x + extent.width;
  const far: number = extent.z + extent.depth;
  let admitted: boolean = true;
  const refuse = (
    axis: string,
    value: unknown,
    reason: string,
    fix: string,
  ): void => {
    admitted = false;
    report({ kind: "site", axis, value, reason, fix });
  };
  const local = ({
    x,
    y,
  }: IAutoMoviePlanarPoint): { x: number; z: number } => ({
    x: x - extent.x,
    z: y - extent.z,
  });

  cuts.forEach(({ path, area }: ITerrainPlaced, i: number): void => {
    const out: IAutoMoviePlanarPoint | undefined = area.outer.find(
      ({ x, y }: IAutoMoviePlanarPoint): boolean =>
        !(x > extent.x && x < right && y > extent.z && y < far),
    );
    if (out !== undefined)
      refuse(
        path,
        local(out),
        `${path} reaches the border of the parcel, and ground must remain around it`,
        "move it inward or widen the parcel",
      );
    for (const other of cuts.slice(i + 1))
      if (meet(area, other.area))
        refuse(
          path,
          other.path,
          `${path} and ${other.path} meet, and ground must remain between them`,
          "move them apart or state them as one",
        );
  });

  regions.forEach(({ path, area }: ITerrainPlaced, i: number): void => {
    const out: IAutoMoviePlanarPoint | undefined = area.outer.find(outside);
    if (out !== undefined)
      refuse(
        path,
        local(out),
        `${path} leaves the parcel`,
        "end it at the parcel's border",
      );
    for (const other of regions.slice(i + 1))
      if (overlapTerrainAreas(area.pieces, other.area.pieces))
        refuse(
          path,
          other.path,
          `${path} and ${other.path} lie over each other`,
          "cut one of them out of the other",
        );
    for (const cut of cuts)
      if (
        overlapTerrainAreas(area.pieces, cut.area.pieces) &&
        !holds(area, cut.area.outer)
      )
        refuse(
          path,
          cut.path,
          `${path} holds a part of ${cut.path} or touches it from outside`,
          "let its outline hold all of that or go round it",
        );
  });

  for (const { source, run, faces } of routes) {
    const path: string = `paths.${source.id}`;
    const out: IAutoMoviePlanarPoint | undefined = faces
      .flatMap(
        ({ polygon }: ITerrainPathPiece): readonly IAutoMoviePlanarPoint[] =>
          polygon,
      )
      .find(outside);
    if (out !== undefined)
      refuse(
        path,
        local(out),
        `${path} leaves the parcel with an edge`,
        "narrow it or move its points inward",
      );
    for (const cut of cuts) {
      const touched: readonly ITerrainPathPiece[] = faces.filter(
        ({ polygon }: ITerrainPathPiece): boolean =>
          overlapTerrainAreas([polygon], cut.area.pieces),
      );
      if (
        touched.some(
          ({ leg }: ITerrainPathPiece): boolean =>
            leg === null || !endTerrainRouteInside(run, leg, cut.area),
        )
      )
        refuse(
          path,
          cut.path,
          `${path} runs over ${cut.path}, where no ground is`,
          "lead it around, or end it there",
        );
    }
  }
  return admitted;

  function outside({ x, y }: IAutoMoviePlanarPoint): boolean {
    return !(x >= extent.x && x <= right && y >= extent.z && y <= far);
  }
}

/** Whether two areas share a point, their borders included. */
function meet(one: ITerrainArea, other: ITerrainArea): boolean {
  return one.pieces.some((piece: readonly IAutoMoviePlanarPoint[]): boolean =>
    other.pieces.some((part: readonly IAutoMoviePlanarPoint[]): boolean =>
      polygonsOverlap(piece, part),
    ),
  );
}

/** Whether a ring lies inside an area without touching its border. */
function holds(
  area: ITerrainArea,
  ring: readonly IAutoMoviePlanarPoint[],
): boolean {
  return (
    polygonInside(ring, area.outer) &&
    [area.outer, ...area.holes].every(
      (border: readonly IAutoMoviePlanarPoint[]): boolean =>
        !touch(ring, border),
    ) &&
    area.holes.every(
      (hole: readonly IAutoMoviePlanarPoint[]): boolean =>
        !polygonsOverlap(hole, ring),
    )
  );
}

/** Whether the borders of two rings share a point. */
function touch(
  one: readonly IAutoMoviePlanarPoint[],
  other: readonly IAutoMoviePlanarPoint[],
): boolean {
  return one.some((from: IAutoMoviePlanarPoint, i: number): boolean =>
    other.some((start: IAutoMoviePlanarPoint, k: number): boolean =>
      segmentsTouch(
        from,
        one[(i + 1) % one.length]!,
        start,
        other[(k + 1) % other.length]!,
      ),
    ),
  );
}
