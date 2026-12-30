import type {
  IAutoMovieEnvironmentFinish,
  IAutoMoviePlanarRegion,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { convexCell } from "../model-form/convexCell";
import { extrudedForms } from "../model-form/extrudedForms";
import type { IWallRun } from "./IWallRun";
import { environmentFrame } from "./environmentFrame";
import { environmentSolid } from "./environmentSolid";
import { wallCorner } from "./wallCorner";

/**
 * One piece of a wall: the prism over a region of its face, cut where the wall ends.
 *
 * @param center The point of the face at the piece's own origin. Absent, the piece keeps the wall's origin.
 */
export function environmentWall(
  id: string, finish: IAutoMovieEnvironmentFinish,
  run: Pick<IWallRun, "a" | "b" | "ends" | "length" | "thickness">, { outer, holes = [] }: IAutoMoviePlanarRegion,
  center: IAutoMovieVector2 = { x: 0, y: 0 },
): ReturnType<typeof environmentSolid> {
  const forms: IModelForm[] = extrudedForms({
    type: "extrusion", depth: run.thickness, outer: [...outer], holes: holes.map((
      ring,
    ) => [...ring]),
  }).flatMap((form): readonly IModelForm[] => {
    const points: readonly IAutoMovieVector3[] = form.cell!.points;
    const moved: IAutoMovieVector3[] = points.map((p) => ({ ...p, x: wallCorner(run, p) }));
    if (moved.every(({ x }, i) => x === points[i]!.x)) return [form];
    const cell: IModelForm | null = convexCell(moved);
    return cell ? [cell] : [];
  });
  if (!forms.length)
    throw new RangeError("The corner of two walls leaves nothing of this piece");
  return environmentSolid(id, finish, forms, environmentFrame({ x: 0 - center.x, y: 0 - center.y, z: 0 }));
}
