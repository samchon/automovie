import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  IAutoMovieBone,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IJointComposer } from "../kinematics/joint-rotation/IJointComposer";
import { prepareJointToQuaternion } from "../pose-resolution/prepareJointToQuaternion";
import {
  identity,
  inverse,
  multiply,
  rotateVector,
} from "../rotation/quaternion";
import { findLastHelperPose } from "./findLastHelperPose";
import { findLastJointPose } from "./findLastJointPose";

/**
 * Prepare where a pose puts the joint that carries a floor.
 *
 * The joint is a bone or a helper that hangs from one, directly or over other
 * helpers. The bone turns under its parent, which stands still.
 *
 * @param skeleton The bones and the helpers, parents before children.
 * @param first The first helper of the floor's chain. Its parent carries the floor.
 * @param jointAxes Clinical axes for the bones that declare none.
 * @param restFrames Clinical rest frames of the bones, where given.
 * @returns The reader of a pose. It gives the joint's turn and slide from rest, in
 *   the joint's own rest frame.
 */
export function prepareFloorSeat(
  skeleton: { readonly bones: readonly IAutoMovieBone[]; readonly helpers: readonly IAutoMovieHelperBone[] },
  first: AutoMovieSkinHelperBone,
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
): (
  placed: readonly IAutoMovieHelperPose[], pose: Pick<IAutoMoviePose, "joints">,
) => ISeat {
  const find = (joint: AutoMovieSkinJoint): IAutoMovieHelperBone | undefined =>
    skeleton.helpers.find(({ bone }) => bone === joint);
  const mounts: { helper: IAutoMovieHelperBone; compose: IJointComposer }[] = [];
  let joint: AutoMovieSkinJoint = find(first)!.parent;
  for (let helper = find(joint); helper !== undefined; helper = find(joint)) {
    mounts.unshift({ helper, compose: prepareJointToQuaternion(helper.axes) });
    joint = helper.parent;
  }
  const base = joint as AutoMovieHumanoidBone;
  const turn: IJointComposer = prepareJointToQuaternion(
    skeleton.bones.find(({ bone }) => bone === base)?.axes ?? jointAxes?.[base],
    restFrames?.[base],
  );

  /** The joint's frame on the resting bone. */
  function lay(
    rotation: IAutoMovieQuaternion,
    placed: readonly IAutoMovieHelperPose[],
  ): ISeat {
    let translation: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const { helper: { bone, rest }, compose } of mounts) {
      const own: IAutoMovieHelperPose | undefined = placed[findLastHelperPose(
        placed,
        bone,
      )];
      translation =
        add(translation, rotateVector(rotation, add(rest.translation, own?.translation ?? ZERO)));
      rotation = multiply(rotation, rest.rotation);
      if (own !== undefined) rotation = multiply(rotation, compose(own));
    }
    return { rotation, translation };
  }
  const rest: ISeat = lay(identity(), []);
  const back: IAutoMovieQuaternion = inverse(rest.rotation);
  return (placed, { joints }) => {
    const own: IAutoMovieJointPose | undefined = findLastJointPose(
      joints,
      base,
    );
    const { rotation, translation } = lay(
      own === undefined ? identity() : turn(own),
      placed,
    );
    return {
      rotation: multiply(back, rotation),
      translation: rotateVector(
        back,
        add(translation, {
          x: -rest.translation.x,
          y: -rest.translation.y,
          z: -rest.translation.z,
        }),
      ),
    };
  };
}

type ISeat = Pick<IAutoMovieTransform, "rotation" | "translation">;

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function add(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}
