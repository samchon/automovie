import type {
  IAutoMovieEnvironmentMass,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { extrudedForms } from "../model-form/extrudedForms";
import { primitiveForm } from "../model-form/primitiveForm";
import { prepareAxisAngle } from "../rotation/quaternion";
import { environmentFrame } from "./environmentFrame";
import { environmentSolid } from "./environmentSolid";

/** @param tell Hears of an outline that crosses itself or a hole, whose parts then stand. */
export function environmentMass(
  id: string, { height, outline, finish }: IAutoMovieEnvironmentMass,
  tell?: (reason: string) => void,
): ReturnType<typeof environmentSolid> {
  if (height <= 0)
    throw new RangeError("Expected positive construction thickness");
  let forms: IModelForm[];
  let frame: IAutoMovieRigidTransform;
  if (outline.type === "rectangle") {
    const { x, z, width, depth } = outline;
    if (width <= 0 || depth <= 0)
      throw new RangeError("Expected positive construction spans");
    frame =
      environmentFrame({ x: x + width / 2, y: height / 2, z: z + depth / 2 });
    forms = [primitiveForm({ type: "box", width, depth, height })];
  } else {
    const point = ({ x, z }: Pick<IAutoMovieVector3, "x" | "z">) => ({
      x,
      y: z,
    });
    forms = extrudedForms({ type: "extrusion", outer: outline.vertices.map(point), depth: height,
      holes: (outline.holes ?? []).map((ring) => ring.map(point)) }, (
        _,
        reason,
      ) => tell?.(reason));
    frame =
      { position: { x: 0, y: height / 2, z: 0 }, rotation: prepareAxisAngle({ x: 1, y: 0, z: 0 })(90) };
  }
  return environmentSolid(id, finish, forms, frame);
}
