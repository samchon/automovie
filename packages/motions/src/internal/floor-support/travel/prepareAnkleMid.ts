import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The midpoint of the ankles on the same pose used for floor support. */
export function prepareAnkleMid(
  bones: IAutoMovieResolvedBones,
): IAutoMovieVector3 {
  const l: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.leftFoot]!.worldPosition;
  const r: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.rightFoot]!.worldPosition;
  return { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2, z: (l.z + r.z) / 2 };
}
