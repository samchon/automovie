import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMoviePrepareChainConstants,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanWeaponGirthGirthRadii } from "../../weapon-contact/HumanWeaponGirthGirthRadii";
import { humanWeaponGirthArmRadii } from "../../weapon-contact/humanWeaponGirthArmRadii";
import { humanWeaponGirthLegRadii } from "../../weapon-contact/humanWeaponGirthLegRadii";

/**
 * A limb's three tapered capsules, each on its own bone and outward: an arm's
 * upper arm, forearm and fist, whose axis ends one forearm radius behind the
 * knuckles, or a leg's thigh, shin and foot, to the ball.
 *
 * @param body The body.
 * @param limb The limb.
 * @param start The action second the capsules first meet others.
 * @param end The action second they stop.
 * @returns The capsules.
 */
export function prepareLimbCapsules(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedWeapon[] {
  const { upper, lower, effector }: IAutoMoviePrepareChainConstants.IConstants["chain"] =
    body.chains[limb]!.chain;
  const arm: boolean = limb === "leftArm" || limb === "rightArm";
  const side: AutoMovieHumanSide =
    limb === "leftArm" || limb === "leftLeg" ? "left" : "right";
  const girths: readonly HumanWeaponGirthGirthRadii[] = arm
    ? humanWeaponGirthArmRadii(body)
    : humanWeaponGirthLegRadii(body);
  const segments: readonly (readonly [string, AutoMovieHumanoidBone, IAutoMovieVector3])[] = [
    [arm ? "upperArm" : "thigh", upper, rest(lower)],
    [arm ? "forearm" : "shin", lower, rest(effector)],
    arm ? ["fist", effector, fist()] : ["foot", effector, ball()],
  ];
  return segments.map(
    ([name, bone, tail], i: number): IAutoMovieMotionHumanPreparedWeapon => {
      const [radius, tailRadius]: HumanWeaponGirthGirthRadii = girths[i]!;
      return {
        id: `${limb}.${name}`,
        bone,
        tip: { x: 0, y: 0, z: 0 },
        tail,
        radius,
        ...(tailRadius === radius ? {} : { tailRadius }),
        start,
        end,
        speed: Infinity,
      };
    },
  );

  /** Where a bone rests in its parent's frame. */
  function rest(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return body.bones[AutoMovieCoreBoneIndex[bone]]!.rest.translation;
  }

  function fist(): IAutoMovieVector3 {
    const reach: IAutoMovieVector3 =
      body.surfaces.sockets[side === "left" ? "fistLeft" : "fistRight"].point;
    const length: number = AutoMovieCoreVector3.length(reach);
    return AutoMovieCoreVector3.scale(
      reach,
      Math.max(0, length - body.measure.forearmRadius) / Math.max(1e-9, length),
    );
  }

  function ball(): IAutoMovieVector3 {
    return body.surfaces.sockets[side === "left" ? "ballLeft" : "ballRight"]
      .point;
  }
}
