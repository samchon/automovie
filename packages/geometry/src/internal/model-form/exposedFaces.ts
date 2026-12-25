import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { cross, length, subtract } from "../vectors/vector3";
import type { IModelForm } from "./IModelForm";
import { formsMesh } from "./formsMesh";

/**
 * The faces of a part's forms that look out of them all, in the forms' order.
 *
 * Two convex cells that share a whole face with opposite normals cover it for
 * each other. A form without a convex cell contributes its mesh faces as exposed,
 * and faces that coincide with the same orientation or meet a covered interface
 * stay exposed; each condition is reported once through `tell`. `skip` leaves out
 * a face by its first corner, its normal and the tolerance of its form.
 */
export function exposedFaces(
  forms: readonly IModelForm[],
  skip: (
    corner: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    tolerance: number,
  ) => boolean = (): boolean => false,
  tell?: (reason: string) => void,
): { loop: IAutoMovieVector3[]; normal: IAutoMovieVector3 }[] {
  interface Face {
    loop: IAutoMovieVector3[];
    normal: IAutoMovieVector3;
    covered: boolean;
  }
  const faces: Face[] = [];
  const located: IPathTree<number, Face> = { next: new Map() };
  let nonConvex: number = 0;
  let ambiguous: number = 0;
  for (const form of forms) {
    const cell = form.cell;
    if (!cell) {
      nonConvex += 1;
      const mesh: IAutoMovieMesh = formsMesh([form]);
      const vertices: IAutoMovieVector3[] = [];
      for (let k: number = 0; k < mesh.positions.length; k += 3)
        vertices.push({
          x: mesh.positions[k]!,
          y: mesh.positions[k + 1]!,
          z: mesh.positions[k + 2]!,
        });
      const tolerance: number = placeWeldDistance(vertices);
      const count: number = mesh.indices?.length ?? vertices.length;
      for (let i: number = 0; i + 2 < count; i += 3) {
        const a: IAutoMovieVector3 = vertices[mesh.indices ? mesh.indices[i]! : i]!;
        const b: IAutoMovieVector3 = vertices[mesh.indices ? mesh.indices[i + 1]! : i + 1]!;
        const c: IAutoMovieVector3 = vertices[mesh.indices ? mesh.indices[i + 2]! : i + 2]!;
        const raw: IAutoMovieVector3 = cross(subtract(b, a), subtract(c, a));
        const size: number = length(raw);
        if (size <= 0) continue;
        const normal: IAutoMovieVector3 = {
          x: raw.x / size,
          y: raw.y / size,
          z: raw.z / size,
        };
        if (skip(a, normal, tolerance)) continue;
        faces.push({ loop: [a, b, c], normal, covered: false });
      }
      continue;
    }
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
      else {
        ambiguous += 1;
        faces.push({ loop, normal, covered: false });
      }
    }
  }
  if (nonConvex > 0)
    tell?.(
      "A form without convex cells has its surface faces kept as exposed, without cancelling faces shared with other cells",
    );
  if (ambiguous > 0)
    tell?.(
      "Cells of a part meet at a face with the same orientation or more than two faces; those faces are kept as exposed",
    );
  return faces.filter((face: Face): boolean => !face.covered);
}
