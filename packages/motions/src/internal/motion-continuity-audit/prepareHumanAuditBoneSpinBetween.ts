import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/** Read a bone's angular change across an interval. */
export function prepareHumanAuditBoneSpinBetween(
  bone: AutoMovieHumanoidBone,
  index: number,
): (a: IAutoMovieResolvedBones, b: IAutoMovieResolvedBones) => number {
  return (a: IAutoMovieResolvedBones, b: IAutoMovieResolvedBones): number => {
    const first: IAutoMovieResolvedBone | undefined = a[index];
    const second: IAutoMovieResolvedBone | undefined = b[index];
    if (first === undefined || second === undefined)
      throw new Error(`A spin reading lost ${bone} between two instants`);
    return (
      (AutoMovieEngineQuaternion.angle(
        first.worldRotation,
        second.worldRotation,
      ) *
        180) /
      Math.PI
    );
  };
}
