import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import type { IWalkLeg } from "./IWalkLeg";
import type { IWalkMass } from "./IWalkMass";

/**
 * Weigh a standing body for its walk.
 *
 * A leg's own centre lies at a share of the way from the hip to the ankle, so
 * it follows a lone ankle by that share. A body without segment masses takes
 * the hip height and the leg of Winter 2009, "Biomechanics and Motor Control of
 * Human Movement", table 4.1.
 */
export function prepareWalkMass(
  rig: IRig,
  bones: IAutoMovieResolvedBones,
  legs: { readonly left: IWalkLeg; readonly right: IWalkLeg },
): IWalkMass {
  const height: number = (legs.left.hip.y + legs.right.hip.y) / 2;
  const profile = rig.segments ?? rig.profile;
  if (!profile?.segments.length) return {
    centre: { x: 0, y: height, z: 0 }, leg: 0.161 * 0.447,
    thigh: { share: 0.1, along: 0.433 }, shank: { share: 0.0465, along: 0.433 },
    foot: { share: 0.0145, centre: { x: 0, y: 0, z: 0 } },
  };
  let whole: Vector = { x: 0, y: 0, z: 0 };
  let share = 0;
  const parts = {
    UpperLeg: { mass: 0, moment: 0 },
    LowerLeg: { mass: 0, moment: 0 },
  };
  let foot = 0;
  let sole: Vector = { x: 0, y: 0, z: 0 };
  for (const { bone, mass, centerOfMass } of profile.segments) {
    const posed = bones[Index[bone as Bone]];
    if (!posed) continue;
    const at: Vector = Rigid.preparePoint({ position: posed.worldPosition, rotation: posed.worldRotation })(
      centerOfMass,
    );
    const part: number = mass / profile.mass;
    whole = V.addScaled(whole, at, part);
    const kind = /(UpperLeg|LowerLeg|Foot|Toes?)$/.exec(bone)?.[1];
    if (!kind) continue;
    const { hip, ankle, thigh, shank } = bone.startsWith("left")
      ? legs.left
      : legs.right;
    share += part * (hip.y - at.y) / (hip.y - ankle.y) / 2;
    if (kind === "UpperLeg" || kind === "LowerLeg") {
      parts[kind].mass += part / 2;
      parts[kind].moment +=
        part / 2 * (kind === "UpperLeg" ? V.distance(at, hip) / thigh : 1 - V.distance(at, ankle) / shank);
    } else {
      foot += part / 2;
      const from: Vector = V.subtract(at, ankle);
      sole = V.addScaled(sole, { x: 0, y: from.y, z: from.z }, part / 2);
    }
  }
  const along = ({ mass, moment }: { mass: number; moment: number }): number => mass > 0
    ? moment / mass
    : 0;
  return {
    centre: whole,
    leg: share,
    thigh: { share: parts.UpperLeg.mass, along: along(parts.UpperLeg) },
    shank: { share: parts.LowerLeg.mass, along: along(parts.LowerLeg) },
    foot: { share: foot, centre: foot > 0 ? V.scale(sole, 1 / foot) : sole },
  };
}
