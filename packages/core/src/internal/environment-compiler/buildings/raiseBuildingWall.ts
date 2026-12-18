import type {
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieRegionTriangulation,
  IAutoMovieResult,
  IAutoMovieWallOpening,
} from "@automovie/interface";

import { buildWall } from "../../mesh-building/buildWall";
import { identity } from "../../rotation/quaternion/identity";
import { of } from "../../rigid-transforms/transform/of";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import { buildEnvironmentSolid } from "../buildEnvironmentSolid";
import { layEnvironmentPlate } from "../layEnvironmentPlate";
import type { IBuildingWall } from "./IBuildingWall";
import type { IBuildingWallSpan } from "./IBuildingWallSpan";
import { regionOfBuildingRings } from "./regionOfBuildingRings";

/**
 * Build a wall with its openings cut, in the wall's own frame.
 *
 * @param wall The wall.
 * @param span Its stretch and ends.
 * @param height Its height, metres.
 * @param openings Holes from the wall's first corner on the floor, which lie
 *   inside the stretch and apart.
 * @param axis Names the wall in a finding.
 * @param report Takes the findings.
 */
export function raiseBuildingWall(
  wall: IBuildingWall,
  span: IBuildingWallSpan,
  height: number,
  openings: readonly IAutoMovieWallOpening[],
  axis: string,
  report: (finding: IEnvironmentFinding) => void,
): IAutoMovieModel | null {
  const parts: Pick<IAutoMovieModelPart, "id" | "geometry" | "transform">[] = [];
  const { stretch } = span;
  if (stretch !== null) {
    const { from, to } = stretch;
    const mesh: IAutoMovieResult<
      IAutoMovieMesh,
      IAutoMovieGeometryError,
      null
    > = buildWall({
      width: to - from,
      height,
      depth: wall.thickness,
      openings: openings.map(
        (opening: IAutoMovieWallOpening): IAutoMovieWallOpening => ({
          ...opening,
          x: opening.x - from,
        }),
      ),
    });
    if (!mesh.success) {
      for (const error of mesh.errors)
        report({
          kind: "parameter",
          axis,
          value: error.value,
          reason: error.reason,
          fix: error.fix,
          source: error,
        });
      return null;
    }
    parts.push({
      id: "stretch",
      geometry: { type: "mesh", mesh: mesh.value },
      transform: of({ x: (from + to) / 2, y: height / 2, z: 0 }, identity()),
    });
  }
  for (const [at, ring] of span.ends.entries()) {
    const region: IAutoMovieRegionTriangulation | null = regionOfBuildingRings(
      [ring],
      axis,
      report,
    );
    if (region === null) return null;
    parts.push(layEnvironmentPlate(`end-${at}`, region, 0, height));
  }
  return buildEnvironmentSolid("wall", "wall", wall.finish, parts);
}
