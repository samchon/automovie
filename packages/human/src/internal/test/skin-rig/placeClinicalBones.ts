import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { ClinicalAxis } from "../../humanoid-rom/ClinicalAxis";
import { DEFAULT_JOINT_AXES } from "../../humanoid-rom/DEFAULT_JOINT_AXES";
import { clinicalFrame } from "../../skin-rig/clinicalFrame";
import type { IHumanBone } from "../../skin-rig/IHumanBone";
import type { IHumanDerivedSkinRig } from "../../skin-rig/IHumanDerivedSkinRig";
import { placeHumanBones } from "../../skin-rig/placeHumanBones";

/**
 * Place bones at clinical angles, whatever their joints admit.
 *
 * The angles are those of the axes and the rest frames, so an arm is asked for as the clinic
 * measures it and not by the coordinates of a ball.
 *
 * @param angles Degrees. A bone that is not listed keeps its rest.
 */
export function placeClinicalBones(
  { skeleton, jointAxes, restFrames }: Pick<IHumanDerivedSkinRig, "jointAxes" | "restFrames"> & {
    readonly skeleton: { readonly bones: readonly IHumanBone[] };
  },
  angles: placeClinicalBones.IAngles,
): readonly IAutoMovieResolvedBone[] {
  return placeHumanBones(skeleton.bones.map((entry): IHumanBone => {
    const { bone, axes, rest }: IHumanBone = entry;
    const listed = angles[bone];
    if (!listed) return entry;
    const [flexion, abduction, twist] = listed;
    const at: Readonly<Record<ClinicalAxis, number>> = { flexion, abduction, twist };
    const { rotation, order, directionOf } = clinicalFrame(
      axes ?? jointAxes[bone] ?? DEFAULT_JOINT_AXES,
      restFrames[bone] ?? {},
      rest.rotation,
      () => true,
    );
    const turned: IAutoMovieQuaternion = order.reduce(
      (turn, name) => AutoMovieGeometryQuaternion.multiply(turn, AutoMovieGeometryQuaternion.prepareAxisAngle(directionOf(name))(at[name])),
      rotation,
    );
    return { ...entry, rest: { ...rest, rotation: turned } };
  }));
}

export namespace placeClinicalBones {
  /** Clinical angles of some bones, degrees. */
  export type IAngles = Readonly<Partial<Record<
    string, readonly [flexion: number, abduction: number, twist: number]
  >>>;
}
