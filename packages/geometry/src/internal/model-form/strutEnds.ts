import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import type { IModelForm } from "./IModelForm";

/** Use the finished axial extent after sizing, overlap or trimming. */
export function strutEnds(
  form: IModelForm,
  { translation, rotation }: IAutoMovieTransform,
): [IAutoMovieVector3, IAutoMovieVector3] {
  const point = preparePoint({ position: translation, rotation });
  if (form.strutWall) {
    const [from, to] = form.strutWall.stations;
    return [point({ x: 0, y: from!.y, z: 0 }), point({ x: 0, y: to!.y, z: 0 })];
  }
  if (form.geometry.type !== "primitive" || !("height" in form.geometry.shape))
    throw new RangeError("A strut station requires a resolved height.");
  const half: number = form.geometry.shape.height / 2;
  return [point({ x: 0, y: -half, z: 0 }), point({ x: 0, y: half, z: 0 })];
}
