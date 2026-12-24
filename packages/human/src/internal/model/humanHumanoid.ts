import {
  AutoMovieGeometryHumanoidRomOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelProducts,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanDigitAxes } from "./humanDigitAxes";

/**
 * Project a registered T onto the VRM hierarchy. Extra centres retain their
 * anatomical parents and offsets even when they have no independent channel.
 * The hallux root defines the common toes pivot on each side. Fingers and thumbs
 * carry the axes of their own bones. Every joint states its range and axes.
 */
export function humanHumanoid(
  rig: IAutoMovieHumanSharedSkeleton,
  id: string,
): IAutoMovieModelProducts.IHumanoid {
  const centres = new Map<AutoMovieHumanJointName, IAutoMovieVector3>();
  const tips = new Map<AutoMovieHumanJointName, IAutoMovieVector3>();
  for (const line of rig.centerlines)
    for (const [index, station] of line.stations.entries())
      for (const name of station.joints) {
        centres.set(name, station.position);
        const next = line.stations[index + 1];
        if (next?.id.endsWith("End")) tips.set(name, next.position);
      }
  const carriers = new Map<AutoMovieHumanJointName, AutoMovieHumanoidBone>();
  const pivots = new Map<AutoMovieHumanoidBone, IAutoMovieVector3>();
  const digits = humanDigitAxes(rig.bones);
  const bones: IAutoMovieBone[] = [];
  const joints: IAutoMovieModelProducts.IHumanoid["joints"][number][] = [];
  for (const { bone, parent, rest } of rig.bones) {
    const ancestor = parent === null ? null : carriers.get(parent)!;
    const centre = centres.get(bone)!;
    const tip = tips.get(bone);
    const carrier = slot(bone, ancestor);
    carriers.set(bone, carrier);
    if (
      carrier === bone ||
      bone === "leftHalluxProximal" ||
      bone === "rightHalluxProximal"
    ) {
      pivots.set(carrier, centre);
      const axes = digits.get(bone);
      bones.push({
        bone: carrier, parent: ancestor, constraint: null,
        // A direct parent already owns this relative transform. Only a
        // collapsed anatomical link changes the origin of the carrier.
        rest: parent === ancestor ? rest : {
          ...rest,
          translation: ancestor === null ? centre : AutoMovieGeometryVector3.subtract(centre, pivots.get(ancestor)!),
        },
        ...(axes ? { axes } : {}),
      });
    }
    joints.push({
      bone,
      parent,
      carrier,
      position: [centre.x, centre.y, centre.z],
      tip: tip ? [tip.x, tip.y, tip.z] : null,
    });
  }
  return {
    skeleton: AutoMovieGeometryHumanoidRomOperations.stateHumanoid({
      id,
      bones,
    }),
    joints,
  };
}

function slot(
  bone: AutoMovieHumanJointName,
  ancestor: AutoMovieHumanoidBone | null,
): AutoMovieHumanoidBone {
  if (
    bone === "atlas" ||
    bone.endsWith("Scapula") ||
    bone.endsWith("Midfoot") ||
    bone.endsWith("Subtalar")
  )
    return ancestor!;
  if (bone.includes("Hallux") || bone.includes("Toe"))
    return bone.startsWith("left") ? "leftToes" : "rightToes";
  return bone as AutoMovieHumanJointName & AutoMovieHumanoidBone;
}
