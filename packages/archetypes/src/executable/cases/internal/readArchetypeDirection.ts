import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../models/core/AutoMovieArchetype";
import type { ArchetypeDirection } from "../ArchetypeDirection";
import { readArchetypePoint } from "./readArchetypePoint";

/**
 * Read a named direction on the model at its joint values.
 *
 * @returns A unit vector.
 * @throws {Error} For two points that coincide, which give no direction.
 */
export function readArchetypeDirection(
  model: AutoMovieArchetype,
  direction: ArchetypeDirection,
): IAutoMovieVector3 {
  if (typeof direction === "string") return unit(direction);
  if ("site" in direction)
    return AutoMovieGeometryQuaternion.rotateVector(
      model.affordance(direction.site).frame.rotation,
      unit(direction.axis),
    );
  const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    readArchetypePoint(model, direction.to),
    readArchetypePoint(model, direction.from),
  );
  if (!(AutoMovieGeometryVector3.length(way) > 0))
    throw new Error("the two points of a direction coincide");
  return AutoMovieGeometryVector3.normalize(way);
}

function unit(axis: "x" | "y" | "z"): IAutoMovieVector3 {
  return { ...AutoMovieGeometryVector3.create(), [axis]: 1 };
}
