import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IModelForm } from "./IModelForm";

/**
 * The faces of convex cells that look out of them all, in the cells' order.
 *
 * Two cells that share a whole face cover it for each other. `skip` leaves out a
 * face by its first corner, its normal and the tolerance of its cell.
 */
export function exposedFaces(
  forms: readonly IModelForm[],
  skip: (
    corner: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    tolerance: number,
  ) => boolean = (): boolean => false,
): { loop: IAutoMovieVector3[]; normal: IAutoMovieVector3 }[] {
  interface Face {
    loop: IAutoMovieVector3[];
    normal: IAutoMovieVector3;
    covered: boolean;
  }
  const faces: Face[] = [];
  const located: IPathTree<number, Face> = { next: new Map() };
  for (const form of forms) {
    const cell = form.cell;
    if (!cell) throw new RangeError("Exposed faces need convex cells");
    const point = preparePoint({
      position: form.frame.translation,
      rotation: form.frame.rotation,
    });
    for (const face of cell.hull.faces) {
      const normal = rotateVector(form.frame.rotation, face.normal);
      const loop = face.loop.map(point);
      if (skip(loop[0]!, normal, cell.hull.tolerance)) continue;
      const node = pathNode(located, [...loop].sort((a, b) => a.x - b.x || a.y - b.y || a.z - b.z)
        .flatMap((p) => [p.x, p.y, p.z]));
      const prior = node.value;
      if (!prior) faces.push(node.value = { loop, normal, covered: false });
      else if (
        !prior.covered &&
        prior.normal.x * normal.x + prior.normal.y * normal.y + prior.normal.z * normal.z < 0
      )
        prior.covered = true;
      else throw new RangeError("Ambiguous interface between the cells of a part");
    }
  }
  return faces.filter((face: Face): boolean => !face.covered);
}
