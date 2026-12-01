import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanWeaponGirthGirthRadii } from "./HumanWeaponGirthGirthRadii";
import { humanWeaponGirthArmRadii } from "./humanWeaponGirthArmRadii";
import { humanWeaponGirthLegRadii } from "./humanWeaponGirthLegRadii";

/*
 * A striking limb's three tapered capsules as prepared weapons, each on its own
 * bone: an arm's upper arm, forearm and fist, its axis ending one forearm
 * radius behind the knuckles, or a leg's thigh, shin and foot, to the ball.
 * Parameter body: The body.
 * Parameter limb: The limb.
 * Parameter from: The action second the weapon becomes live.
 * Parameter to: The action second it stops striking.
 * Returns: The weapons, outward.
 */
export function humanWeaponSegments(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedWeapon[] {
  const side: AutoMovieHumanSide = limb.startsWith("left") ? "left" : "right";
  const arm: boolean = limb.endsWith("Arm");
  const bones: readonly AutoMovieHumanoidBone[] = arm
    ? [`${side}UpperArm`, `${side}LowerArm`, `${side}Hand`]
    : [`${side}UpperLeg`, `${side}LowerLeg`, `${side}Foot`];
  const radii: readonly HumanWeaponGirthGirthRadii[] = arm
    ? humanWeaponGirthArmRadii(body)
    : humanWeaponGirthLegRadii(body);
  return bones.map(
    (
      bone: AutoMovieHumanoidBone,
      i: number,
    ): IAutoMovieMotionHumanPreparedWeapon => {
      const next: AutoMovieHumanoidBone | undefined = bones[i + 1];
      const [radius, tailRadius]: HumanWeaponGirthGirthRadii = radii[i]!;
      return {
        id: `${limb}.${(arm ? ARM_SEGMENTS : LEG_SEGMENTS)[i]!}`,
        bone,
        tip: { x: 0, y: 0, z: 0 },
        tail:
          next !== undefined
            ? body.bones[AutoMovieEngineBoneIndex[next]]!.rest.translation
            : arm
              ? fist(body, side)
              : body.surfaces.sockets[
                  side === "left" ? "ballLeft" : "ballRight"
                ].point,
        radius,
        ...(tailRadius === radius ? {} : { tailRadius }),
        from,
        to,
        speed: Infinity,
      };
    },
  );
}

/*
 * A fist's axis end in the hand's frame: one forearm radius behind the knuckles.
 */
function fist(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 {
  const reach: IAutoMovieVector3 =
    body.surfaces.sockets[side === "left" ? "fistLeft" : "fistRight"].point;
  const length: number = AutoMovieEngineVector3.length(reach);
  return AutoMovieEngineVector3.scale(
    reach,
    Math.max(0, length - body.measure.forearmRadius) / Math.max(1e-9, length),
  );
}

/*
 * An arm's segments, outward.
 */
const ARM_SEGMENTS: readonly string[] = ["upperArm", "forearm", "fist"];

/*
 * A leg's segments, outward.
 */
const LEG_SEGMENTS: readonly string[] = ["thigh", "shin", "foot"];
