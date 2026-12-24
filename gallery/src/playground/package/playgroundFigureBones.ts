import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom } from "@automovie/human";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieHumanBindBone,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import type { SceneTrack } from "../../scenes/SceneTrack";

/**
 * Join each bone that a performer is drawn with to the joint of the performed
 * rig that turns it.
 *
 * The performed rig may turn several drawn bones with one joint. The first of
 * them has that joint. A bone that shares it with its parent has none of its
 * own. Where the rig states no axes or range, the humanoid tables it is
 * performed with hold.
 *
 * @param bind The drawn bones.
 * @param rig The performed rig, with the joint that carries each drawn bone.
 * @returns The drawn bones in the same order, each with its joint.
 */
export function playgroundFigureBones(
  bind: readonly IAutoMovieHumanBindBone[],
  rig: IAutoMovieModelProducts.IHumanoid,
): readonly (IAutoMovieHumanBindBone & SceneTrack.IJoint)[] {
  const carriers: ReadonlyMap<string, AutoMovieHumanoidBone> = new Map(
    rig.joints.map(({ bone, carrier }) => [bone, carrier]),
  );
  const joints: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieBone> = new Map(
    rig.skeleton.bones.map((bone: IAutoMovieBone) => [bone.bone, bone]),
  );
  return bind.map((drawn: IAutoMovieHumanBindBone): IAutoMovieHumanBindBone & SceneTrack.IJoint => {
    const carrier: AutoMovieHumanoidBone | undefined = carriers.get(drawn.bone);
    const joint: IAutoMovieBone | undefined = carrier === undefined ? undefined : joints.get(carrier);
    if (carrier === undefined || joint === undefined)
      throw new Error(`The performed rig has no joint that carries ${drawn.bone}.`);
    if (drawn.parent !== null && carriers.get(drawn.parent) === carrier) return drawn;
    return {
      ...drawn,
      axes: joint.axes ?? AutoMovieGeometryHumanoidJointAxes[carrier] ?? AutoMovieGeometryDefaultJointAxes,
      constraint: joint.constraint ?? AutoMovieHumanDefaultHumanoidRom[carrier] ?? null,
      restRotation: joint.rest.rotation,
    };
  });
}
