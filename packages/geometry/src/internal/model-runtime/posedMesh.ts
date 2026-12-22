import type { IAutoMovieMesh, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { admitRigidTransform } from "../articulated-rig/admitRigidTransform";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";

/** Detach the drawing once. Rigid placement changes neither topology nor attribute ownership. */
export function posedMesh(part: IAutoMovieModelPart, source: IAutoMovieMesh): IAutoMovieMesh {
  if (part.attachedBone !== null || source.skin || source.partSkin || source.targets?.length || source.contact)
    throw new RangeError(`The drawing on ${part.id} requires deformation`);
  if ((source.indices?.length ?? source.positions.length / 3) < 3)
    throw new RangeError(`No drawn triangles on ${part.id}`);
  const result: IAutoMovieMesh = structuredClone(source);
  if (!part.transform) return result;
  const { translation, rotation } = admitRigidTransform(part.transform);
  apply(result.positions, preparePoint({ position: translation, rotation }));
  if (result.normals) apply(result.normals, (n: IAutoMovieVector3): IAutoMovieVector3 => rotateVector(rotation, n));
  return result;

  function apply(values: number[], place: (v: IAutoMovieVector3) => IAutoMovieVector3): void {
    for (let k: number = 0; k < values.length; k += 3) {
      const { x, y, z } = place({ x: values[k]!, y: values[k + 1]!, z: values[k + 2]! });
      // Rigid placement of distant coordinates can overflow to Infinity.
      if (Math.abs(x) === Infinity || Math.abs(y) === Infinity || Math.abs(z) === Infinity)
        throw new RangeError(`Unrepresentable placement on ${part.id}`);
      values[k] = x;
      values[k + 1] = y;
      values[k + 2] = z;
    }
  }
}
