import type {
  IAutoMovieAffordance,
  IAutoMovieEnvironmentLiftLanding,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { of } from "../../rigid-transforms/transform/of";
import { identity } from "../../rotation/quaternion/identity";
import { buildEnvironmentSolid } from "../buildEnvironmentSolid";
import type { ILiftPlan } from "./ILiftPlan";

/**
 * Build the slab of a stop in the stop's frame, with the nosing that carries what
 * the doors reach into the shaft.
 *
 * Its site `floor` is the slab before the wall, and `sill` is the strip as wide as
 * the clear passage from the edge at the car to the slab's end, as the landing of
 * `buildLiftEnvironment` of automovie `aae68a6b2c` had them.
 */
export function buildLiftLanding(
  { content: { gap }, doors, clear, inner, outer, end, across }: ILiftPlan,
  { thickness, finish }: IAutoMovieEnvironmentLiftLanding,
): IAutoMovieModel {
  const width: number = across!;
  const parts: Pick<IAutoMovieModelPart, "id" | "geometry" | "transform">[] = [
    plate("slab", width, outer, end),
    ...(inner > gap ? [plate("nosing", doors.width, gap, inner)] : []),
  ];
  return {
    ...buildEnvironmentSolid("landing", "lift landing", finish, parts),
    affordances: [
      surface("floor", width, end - outer, 0, (outer + end) / 2),
      surface("sill", clear.width, end - gap, clear.center, (gap + end) / 2),
    ],
  };

  function plate(
    id: string,
    across: number,
    from: number,
    to: number,
  ): Pick<IAutoMovieModelPart, "id" | "geometry" | "transform"> {
    return {
      id,
      geometry: {
        type: "primitive",
        shape: {
          type: "box",
          width: across,
          height: thickness,
          depth: to - from,
        },
      },
      transform: of(
        { x: 0, y: -thickness / 2, z: (from + to) / 2 },
        identity(),
      ),
    };
  }
}

function surface(
  id: string,
  width: number,
  depth: number,
  x: number,
  z: number,
): IAutoMovieAffordance {
  return {
    id,
    kind: "surface",
    extent: null,
    width,
    depth,
    frame: of({ x, y: 0, z }, identity()),
  };
}
