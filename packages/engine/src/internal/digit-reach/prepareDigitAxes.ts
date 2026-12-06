import type { AutoMovieHumanoidBone, IAutoMovieBone, IAutoMovieJointAxes, IAutoMovieJointPose, IAutoMovieQuaternion, IAutoMovieResolvedBone, IAutoMovieResolvedBones, IAutoMovieRestFrame, IAutoMovieVector3 } from "@automovie/interface";
import type { IJointComposer } from "../kinematics/joint-rotation/IJointComposer";
import { DEFAULT_JOINT_AXES } from "../kinematics/joint-axes/DEFAULT_JOINT_AXES";
import { normalizeClinicalJointAxes } from "../kinematics/joint-axes/normalizeClinicalJointAxes";
import { skeletonJointAxes } from "../kinematics/joint-axes/skeletonJointAxes";
import { validateClinicalJointAxesBasis } from "../kinematics/joint-axes/validateClinicalJointAxesBasis";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import { scale } from "../vectors/vector3";
import { DIGIT_AXES } from "./DIGIT_AXES";
import type { IDigitAxisReader } from "./IDigitAxisReader";
import type { IDigitFit } from "./IDigitFit";
import type { IDigitLink } from "./IDigitLink";
import type { IDigitVariable } from "./IDigitVariable";
import { prepareJointToQuaternionOnBasis } from "../kinematics/joint-rotation/prepareJointToQuaternionOnBasis";
import type { IJacobianVariable } from "../kinematics/jacobian/IJacobianVariable";

/** Bind revolute coordinates to their own FK convention and effector chain. */
export function prepareDigitAxes(
  input: IDigitFit,
  links: readonly IDigitLink[],
  variables: readonly IDigitVariable[],
  records: readonly (IAutoMovieBone | undefined)[],
  effector: number,
): readonly IDigitAxisReader[] | undefined {
  const ancestors: boolean[] = [];
  let current: number = effector;
  for (;;) {
    const bone: IAutoMovieBone | undefined = records[current];
    if (bone === undefined || ancestors[current] === true) return undefined;
    ancestors[current] = true;
    if (bone.parent === null) break;
    current = BONE_INDEX[bone.parent];
  }
  const axes: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
  > =
    input.rig?.jointAxes ??
    skeletonJointAxes(
      input.skeleton,
      input.jointAxes,
    );
  const readers: IDigitAxisReader[] = [];
  for (const link of links) {
    const { index, bone, from, to } = link;
    if (from === to) continue;
    if (ancestors[index] !== true) return undefined;
    const given: IAutoMovieJointAxes =
      axes[bone] ?? DEFAULT_JOINT_AXES;
    if (
      validateClinicalJointAxesBasis(given, "digit axes")
        .length !== 0
    )
      return undefined;
    const basis: IAutoMovieJointAxes =
      normalizeClinicalJointAxes(given, "digit axes");
    const frame: IAutoMovieRestFrame | undefined = input.restFrames?.[bone];
    const compose: IJointComposer =
      prepareJointToQuaternionOnBasis(
        basis,
        frame,
      );
    const order: readonly IDigitVariable["axis"][] =
      basis.rotationOrder === "flexion-abduction-twist"
        ? DIGIT_AXES
        : basis.twistPlacement === "distal"
          ? ["abduction", "flexion", "twist"]
          : ["twist", "abduction", "flexion"];
    for (let i: number = from; i < to; ++i) {
      const { axis, range, link: slot } = variables[i]!;
      if (range !== null && range.min === range.max) return undefined;
      const direction: IAutoMovieVector3 = scale(
        basis[axis],
        frame?.[axis]?.sign ?? 1,
      );
      if (input.rig !== undefined) {
        // A supplied rig owns its affine frames. Match the zero and quarter
        // turn of this isolated coordinate before using the supplied mapping.
        const neutral: number = frame?.[axis]?.neutral ?? 0;
        const quarterTurn: number = neutral + 90;
        if (quarterTurn - neutral !== 90) return undefined;
        for (const angle of [neutral, quarterTurn]) {
          const probe: IAutoMovieJointPose = {
            bone,
            flexion: null,
            abduction: null,
            twist: null,
            [axis]: angle,
          };
          const expected: IAutoMovieQuaternion = compose(probe);
          const actual: IAutoMovieQuaternion = input.rig.joint(probe);
          if (
            actual.x !== expected.x ||
            actual.y !== expected.y ||
            actual.z !== expected.z ||
            actual.w !== expected.w
          )
            return undefined;
        }
      }
      const after: readonly IDigitVariable["axis"][] = order.slice(
        order.indexOf(axis) + 1,
      );
      const flexion: boolean = after.includes("flexion");
      const abduction: boolean = after.includes("abduction");
      const twist: boolean = after.includes("twist");
      // For R = parent · rest · prefix · R_axis · suffix, R·suffix⁻¹
      // carries the axis into world. R_axis fixes its own axis.
      readers.push(
        (
          joints: readonly IAutoMovieJointPose[],
          frames: IAutoMovieResolvedBones,
        ): IJacobianVariable => {
          const bone: IAutoMovieResolvedBone = frames[index]!;
          const rotation: IAutoMovieQuaternion =
            after.length === 0
              ? bone.worldRotation
              : multiply(
                  bone.worldRotation,
                  inverse(
                    compose({
                      flexion: flexion ? joints[slot]!.flexion : null,
                      abduction: abduction ? joints[slot]!.abduction : null,
                      twist: twist ? joints[slot]!.twist : null,
                    }),
                  ),
                );
          return {
            axis: rotateVector(rotation, direction),
            origin: bone.worldPosition,
          };
        },
      );
    }
  }
  return readers;
}
