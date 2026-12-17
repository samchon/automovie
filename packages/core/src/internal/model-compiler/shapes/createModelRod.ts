import type {
  IAutoMovieModelShapeStrut,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IModelSolid } from "../IModelSolid";
import { createModelPrimitive } from "./createModelPrimitive";

/** A bar's thickness in metres and its ends. */
export interface IModelRod {
  readonly radius?: number | undefined;
  readonly section?: IAutoMovieModelShapeStrut.ISection | undefined;
  readonly round?: boolean | undefined;
}

/**
 * A straight bar along local Y, centred on its frame: a cylinder, a capsule whose
 * round ends stand beyond `length`, or a box.
 *
 * The three sections are those MuJoCo `da8449a12f` gives a geometry between two
 * points (`mjCGeom::Compile`, `src/user/user_objects.cc`).
 *
 * @throws {Error} If it states no section or two, or rounds a box.
 */
export function createModelRod(
  bar: IModelRod,
  length: number,
  local?: IAutoMovieRigidTransform,
): IModelSolid {
  const { radius, section, round } = bar;
  if ((radius === undefined) === (section === undefined))
    throw new Error("it takes one of radius and section");
  if (radius !== undefined)
    return createModelPrimitive(
      { type: round === true ? "capsule" : "cylinder", radius, height: length },
      local,
    );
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
