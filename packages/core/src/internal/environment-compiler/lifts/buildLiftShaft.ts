import type {
  IAutoMovieEnvironmentFinish,
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieResult,
  IAutoMovieWallOpening,
} from "@automovie/interface";

import { buildWall } from "../../mesh-building/buildWall";
import { of } from "../../rigid-transforms/transform/of";
import { identity } from "../../rotation/quaternion/identity";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import { buildEnvironmentSolid } from "../buildEnvironmentSolid";
import type { ILiftPlan } from "./ILiftPlan";
import type { ILiftStop } from "./ILiftStop";

/**
 * Build a free shaft in the lift's frame: a front wall with a hole at every stop,
 * a back, two sides between them, a floor and a ceiling, whose faces touch and
 * never cross.
 *
 * Ports `liftShaftParts` of automovie `aae68a6b2c`
 * (`lift-construction/liftShaftParts.ts`), which had no floor and no ceiling. The
 * declaration states the pit and the overhead, and these plates end them.
 *
 * @param plan The lift.
 * @param shaft The shaft's inner faces.
 * @param finish Its look.
 * @param stops The stops from the lowest up.
 * @param report Takes the findings.
 */
export function buildLiftShaft(
  { content: { wall }, doors, inner, middle }: ILiftPlan,
  { left, right, back, bottom, top }: ILiftPlan.IShaft,
  finish: IAutoMovieEnvironmentFinish,
  stops: readonly ILiftStop[],
  report: (finding: IEnvironmentFinding) => void,
): IAutoMovieModel | null {
  const floor: number = stops[0]!.height + bottom;
  const ceiling: number = stops[stops.length - 1]!.height + top;
  const height: number = ceiling - floor + 2 * wall;
  const width: number = right - left;
  const x: number = (left + right) / 2;
  const y: number = (floor + ceiling) / 2;
  const front: IAutoMovieResult<
    IAutoMovieMesh,
    IAutoMovieGeometryError,
    null
  > = buildWall({
    width: width + 2 * wall,
    height,
    depth: wall,
    openings: stops.map(
      (stop): IAutoMovieWallOpening => ({
        id: stop.id,
        x: wall - left - doors.width / 2,
        y: wall + stop.height - floor,
        width: doors.width,
        height: doors.height,
      }),
    ),
  });
  if (!front.success) {
    for (const error of front.errors)
      report({
        kind: "parameter",
        axis: "doors.model",
        value: error.value,
        reason: error.reason,
        fix: error.fix,
        source: error,
      });
    return null;
  }
  const depth: number = inner - back;
  const z: number = (inner + back) / 2;
  return buildEnvironmentSolid("shaft", "lift shaft", finish, [
    {
      id: "front",
      geometry: { type: "mesh", mesh: front.value },
      transform: of({ x, y, z: middle }, identity()),
    },
    box("back", width + 2 * wall, height, wall, x, y, back - wall / 2),
    box("left", wall, height, depth, left - wall / 2, y, z),
    box("right", wall, height, depth, right + wall / 2, y, z),
    box("floor", width, wall, depth, x, floor - wall / 2, z),
    box("ceiling", width, wall, depth, x, ceiling + wall / 2, z),
  ]);
}

function box(
  id: string,
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number,
): Pick<IAutoMovieModelPart, "id" | "geometry" | "transform"> {
  return {
    id,
    geometry: {
      type: "primitive",
      shape: { type: "box", width, height, depth },
    },
    transform: of({ x, y, z }, identity()),
  };
}
