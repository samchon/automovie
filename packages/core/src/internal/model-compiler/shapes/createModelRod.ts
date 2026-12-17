import type {
  IAutoMovieModelShapeStrut,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IModelSolid } from "../IModelSolid";
import { createModelPrimitive } from "./createModelPrimitive";

/**
 * A straight bar along local Y, centred on its frame: a cylinder, a capsule whose
 * round ends stand beyond `length`, or a box.
 *
 * The three sections are those MuJoCo `da8449a12f` gives a geometry between two
 * points (`mjCGeom::Compile`, `src/user/user_objects.cc`). A radius stated by
 * weight is that of the cylinder whose `GetVolume` there times the density is
 * the mass.
 *
 * @throws {Error} If it states no section or two, or rounds a box or a bar whose
 *   radius its weight gives.
 */
export function createModelRod(
  bar: Pick<IAutoMovieModelShapeStrut, "radius" | "section" | "round">,
  length: number,
  local?: IAutoMovieRigidTransform,
): IModelSolid {
  const { radius, section, round } = bar;
  if ((radius === undefined) === (section === undefined))
    throw new Error("it takes one of radius and section");
  if (radius !== undefined) {
    if (typeof radius === "number")
      return createModelPrimitive(
        { type: round === true ? "capsule" : "cylinder", radius, height: length },
        local,
      );
    if (round === true)
      throw new Error("a bar with round ends states its radius in metres");
    const { mass, density }: IAutoMovieModelShapeStrut.IWeight = radius;
    if (!(mass > 0 && mass < Infinity && density > 0 && density < Infinity))
      throw new Error(
        `its ${mass} kg at ${density} kg/m3 give a bar no positive radius`,
      );
    return createModelPrimitive(
      {
        type: "cylinder",
        radius: Math.sqrt(mass / (density * Math.PI * length)),
        height: length,
      },
      local,
    );
  }
  if (round === true) throw new Error("only a round bar has round ends");
  return createModelPrimitive(
    {
      type: "box",
      width: section!.width,
      height: length,
      depth: section!.depth,
    },
    local,
  );
}
