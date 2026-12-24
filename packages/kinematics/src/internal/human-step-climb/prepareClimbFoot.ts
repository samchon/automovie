import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieHumanEffectorPointLimit,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { supportSocket } from "../human-support/supportSocket";
import type { ITravelLeg } from "../human-travel/ITravelLeg";
import { prepareTravelLeg } from "../human-travel/prepareTravelLeg";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IClimbClock } from "./IClimbClock";

export function prepareClimbFoot(
  clock: IClimbClock, rig: IRig, bones: IAutoMovieResolvedBones, side: AutoMovieHumanSide,
): IAutoMovieResult<IFoot, IAutoMovieCompilerFinding, null> {
  const owner: string = "motion.stepClimb";
  const foot = `${side}Foot` as const;
  const ankle = bones[Index[foot]];
  const knee = bones[Index[`${side}LowerLeg`]]?.worldPosition;
  const hip = bones[Index[`${side}UpperLeg`]]?.worldPosition;
  const leg: ITravelLeg | null = prepareTravelLeg(clock, bones, side);
  if (!leg || !ankle || !hip || !knee)
    return motionFailure(owner, "reach", foot, "a measured leg spanning adjacent steps",
      "The standing leg has no vertical reach at this spacing.", ["props", "tread"]);

  const tolerance: number = Tolerance.FILM_SITE;
  const points: Vector[] = [];
  const limits: IAutoMovieHumanEffectorPointLimit[] = [];
  for (const name of ["heel", "ball", "toe"]) {
    const site: string = name + (side === "left" ? "Left" : "Right");
    const frame: Frame | undefined = supportSocket(rig, bones, foot, site);
    if (!frame) return motionFailure(owner, "reference", site, "a measured sole socket",
      "The flight needs the full heel to toe envelope.");
    points.push(
      V.add(
        ankle.worldPosition,
        Q.rotateVector(ankle.worldRotation, frame.position),
      ),
    );
    limits.push({ contact: frame.position, bound: tolerance });
  }
  const heel: number = Math.min(...points.map((p) => p.z));
  const toe: number = Math.max(...points.map((p) => p.z));
  const lowest: number = Math.min(...points.map((p) => p.y));
  if (
    !(Math.abs(lowest) <= tolerance &&
    heel < ankle.worldPosition.z &&
    ankle.worldPosition.z < toe)
  )
    return motionFailure(owner, "base", foot, "a standing sole on the entered floor",
      "The measured footprint cannot support the entered ankle.");
  function contact(
    station: number,
    near: number,
    far: number,
  ): Vector | undefined {
    const i: number = points.findIndex(({ y, z }) => Math.abs(y) <= tolerance &&
      station + z >= near && station + z <= far);
    return limits[i]?.contact;
  }

  // Rotate the measured ankle-to-knee ray to the flat foot's flexion
  // ceiling. Its endpoint is the knee centre used by the pelvis constraint.
  const constraint = rig.skeleton!.bones.find((item) => item.bone === foot)?.constraint ??
    AutoMovieHumanDefaultHumanoidRom[foot];
  const angle: number = (constraint?.flexion?.max ?? 0) * Q.DEG2RAD;
  const shin: Vector = V.subtract(knee, ankle.worldPosition);
  const thigh: number = Math.hypot(knee.y - hip.y, knee.z - hip.z);
  const kneeY: number = shin.y * Math.cos(angle) - shin.z * Math.sin(angle);
  const kneeZ: number = shin.y * Math.sin(angle) + shin.z * Math.cos(angle);
  return {
    success: true,
    value: {
      side,
      leg,
      heel,
      toe,
      limits,
      contact,
      thigh,
      kneeY,
      kneeZ,
      rotation: Q.multiply(clock.entry.rotation, ankle.worldRotation),
    },
  };
}

interface IFoot {
  readonly side: AutoMovieHumanSide;
  readonly leg: ITravelLeg;
  readonly rotation: Frame["rotation"];
  readonly heel: number;
  readonly toe: number;
  readonly thigh: number;
  readonly kneeY: number;
  readonly kneeZ: number;
  readonly limits: readonly IAutoMovieHumanEffectorPointLimit[];
  contact(station: number, near: number, far: number): Vector | undefined;
}
