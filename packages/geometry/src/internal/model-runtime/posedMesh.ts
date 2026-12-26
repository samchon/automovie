import type {
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { admitRigidTransform } from "../articulated-rig/admitRigidTransform";
import { copyPlainContent } from "../plain-content/copyPlainContent";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";

/** Detach the drawing once. Rigid placement changes neither topology nor attribute ownership. */
export function posedMesh(
  part: IAutoMovieModelPart,
  source: IAutoMovieMesh,
): IAutoMovieMesh {
  if (
    part.attachedBone !== null ||
    source.skin ||
    source.targets?.length ||
    source.contact
  )
    throw new RangeError(`The drawing on ${part.id} requires deformation`);
  if ((source.indices?.length ?? source.positions.length / 3) < 3)
    throw new RangeError(`No drawn triangles on ${part.id}`);
  if (!part.transform) return copyPlainContent(source);
  const { translation, rotation } = admitRigidTransform(part.transform);
  return {
    ...copyPlainContent({ ...source, positions: [], normals: null }),
    positions: placed(
      source.positions,
      preparePoint({ position: translation, rotation }),
    ),
    normals: source.normals && placed(source.normals, (n) => rotateVector(rotation, n)),
  };

  function placed(
    values: ArrayLike<number>,
    place: (v: IAutoMovieVector3) => IAutoMovieVector3,
  ): number[] {
    const result: number[] = new Array<number>(values.length);
    for (let k: number = 0; k < values.length; k += 3) {
      const { x, y, z } = place({
        x: values[k]!,
        y: values[k + 1]!,
        z: values[k + 2]!,
      });
      // Rigid placement of distant coordinates can overflow to Infinity.
      if (
        Math.abs(x) === Infinity ||
        Math.abs(y) === Infinity ||
        Math.abs(z) === Infinity
      )
        throw new RangeError(`Unrepresentable placement on ${part.id}`);
      result[k] = x;
      result[k + 1] = y;
      result[k + 2] = z;
    }
    return result;
  }
}
