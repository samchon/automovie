import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanSignature,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex, AutoMovieEngineKinematics } from "@automovie/engine";
import { prepareHumanSignatureBones } from "./prepareHumanSignatureBones";

/**
 * A region of the performer's body placed on their displayed bones.
 *
 * @param reader The performer.
 * @param name The region.
 * @returns The reader of world metres at a film second, which throws an
 *   `Error` when the rig lacks the region's bone.
 */
export function prepareHumanSignatureRegion(
  reader: IAutoMovieMotionHumanSignature.IRegion,
  name: AutoMovieHumanoidRegion,
): (t: number) => IAutoMovieVector3 {
  const bones: (t: number) => IAutoMovieResolvedBones = prepareHumanSignatureBones(reader);
  const frame = reader.body.surfaces.regions[name];
  const index: number = AutoMovieEngineBoneIndex[frame.bone];
  const place: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      frame,
    );
  return (t: number): IAutoMovieVector3 => {
    const bone: IAutoMovieResolvedBone | undefined = bones(t)[index];
    if (bone === undefined) throw new Error(`No ${frame.bone}`);
    return place(bone).point;
  };
}
