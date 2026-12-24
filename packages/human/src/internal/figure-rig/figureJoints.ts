import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryJointRomOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieFlexedCeiling,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieRigAxis,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
  IAutoMovieRigJointBall,
  IAutoMovieRigStrength,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanDefaultHumanoidRom } from "../../rom/AutoMovieHumanDefaultHumanoidRom";
import { AutoMovieHumanoidRestFrame } from "../../rom/AutoMovieHumanoidRestFrame";
import { readHumanJointStrength } from "../joint/read-human-joint-strength/readHumanJointStrength";
import { readHumanLegStrength } from "../joint/read-human-joint-strength/readHumanLegStrength";
import type { IHumanFigure } from "./IHumanFigure";

/**
 * Join each rigid part to its parent, with clinical angles as coordinates.
 *
 * A coordinate has the value that the clinic reads and rests at 0, so the figure stands
 * upright with hanging arms. An axis turns the way its clinical value rises. The order of
 * the axes is that of the shared skeleton, and an axis without a range is left out. A
 * digit turns about its own axes, which follow the way its bones point.
 *
 * The shoulder alone is a ball. Its middle axis passes 90 degrees when an arm is raised
 * forward, and there three turns in a row lose a direction.
 */
export function figureJoints({ solids, person, axes: own }: Pick<IHumanFigure, "solids" | "person" | "axes">): readonly IAutoMovieRigJoint[] {
  const origins: ReadonlyMap<string, IAutoMovieVector3> = new Map(solids.map(({ carrier }) => [carrier.bone, carrier.origin]));
  return solids.flatMap(({ carrier: { bone, parent, origin } }): readonly IAutoMovieRigJoint[] => {
    if (parent === null) return [];
    const position: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(origin, origins.get(parent)!);
    const limits: IAutoMovieJointConstraint | undefined = AutoMovieHumanDefaultHumanoidRom[bone];
    if (limits === undefined) throw new Error(`The table of ranges has no row for ${bone}.`);
    if (bone === "leftUpperArm" || bone === "rightUpperArm")
      return [{
        id: bone, parent, child: bone,
        frame: {
          position,
          // Clinical 0 is the hanging arm, a quarter turn from the arm of the T-pose.
          rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(restAngle(bone, "abduction")),
        },
        motion: shoulder(bone, limits),
      }];
    return [{
      id: bone, parent, child: bone,
      frame: { position, rotation: AutoMovieGeometryQuaternion.identity() },
      motion: { type: "axes", axes: axes(bone, limits) },
    }];
  });

  function axes(bone: AutoMovieHumanoidBone, limits: IAutoMovieJointConstraint): readonly IAutoMovieRigAxis[] {
    const basis: IAutoMovieJointAxes = own.get(bone) ?? AutoMovieGeometryHumanoidJointAxes[bone] ?? AutoMovieGeometryDefaultJointAxes;
    return orderOf(basis).flatMap((name): readonly IAutoMovieRigAxis[] => {
      const range: IAutoMovieAngleRange | null = limits[name];
      if (range === null) return [];
      const sign: number = AutoMovieHumanoidRestFrame[bone]?.[name]?.sign ?? 1;
      const { x, y, z } = AutoMovieGeometryVector3.normalize(basis[name]);
      // Adding 0 leaves no negative zero, which would be another content.
      const direction: IAutoMovieVector3 = { x: sign * x + 0, y: sign * y + 0, z: sign * z + 0 };
      const flexed: IAutoMovieFlexedCeiling | null | undefined =
        name === "abduction" ? limits.abductionFlexed : name === "twist" ? limits.twistFlexed : null;
      const freedom: IAutoMovieRigFreedom = {
        range: { least: range.min, most: Math.max(range.max, flexed?.max ?? range.max) },
        rest: 0,
        ...(flexed ? {
          rangeBy: {
            coordinate: { of: bone, axis: "flexion" },
            rows: [
              { at: 0, least: range.min, most: range.max },
              { at: flexed.flexion, least: range.min, most: flexed.max },
            ],
          },
        } : {}),
        ...strength(bone, name, 1),
      };
      return [{ id: name, motion: "turn", direction, ...freedom }];
    });
  }

  /**
   * The ball about the hanging arm. `x` raises it forward, `y` toward the right of the
   * figure, and `twist` turns it about the way to the elbow.
   */
  function shoulder(bone: "leftUpperArm" | "rightUpperArm", limits: IAutoMovieJointConstraint): IAutoMovieRigJointBall {
    const sign: 1 | -1 = bone === "leftUpperArm" ? 1 : -1;
    return {
      type: "ball",
      axis: { x: sign, y: 0, z: 0 },
      side: { x: 0, y: -sign, z: 0 },
      x: { ...clinical("flexion", 1), rest: 0 },
      y: { ...clinical("abduction", -sign), rest: 0 },
      twist: { ...clinical("twist", -sign), rest: 0 },
    };

    /** The freedom of a coordinate that rises with the clinical value or against it. */
    function clinical(name: AutoMovieClinicalAxis, way: number): Pick<IAutoMovieRigFreedom, "range" | "strength"> {
      const { min, max } = limits[name]!;
      return {
        range: way > 0 ? { least: min, most: max } : { least: 0 - max, most: 0 - min },
        ...strength(bone, name, way),
      };
    }
  }

  /**
   * What was measured of the person's strength. Without a measurement it stays unknown.
   *
   * Hip, knee and ankle bend by tables over angle and speed. Each other torque is one
   * number, because no study of it was found that changed both.
   */
  function strength(bone: AutoMovieHumanoidBone, name: AutoMovieClinicalAxis, way: number): Pick<IAutoMovieRigFreedom, "strength"> {
    if (person === null) return {};
    const motions = name === "flexion" ? LEG_MOTIONS[bone.replace(/^(left|right)/u, "")] : undefined;
    const single = readHumanJointStrength(person, bone, name);
    if (motions === undefined && single === undefined) return {};
    const [toMaximum, toMinimum]: readonly IAutoMovieRigStrength.IDirection[] = motions
      ? motions.map((motion) => readHumanLegStrength(person, motion))
      : [{ most: single!.toMaximum }, { most: single!.toMinimum }];
    return { strength: way > 0 ? { raising: toMaximum!, lowering: toMinimum! } : { raising: toMinimum!, lowering: toMaximum! } };
  }
}

/** The motions toward the clinical maximum and minimum of a bone's flexion. */
const LEG_MOTIONS: Readonly<Record<string, readonly [Parameters<typeof readHumanLegStrength>[1], Parameters<typeof readHumanLegStrength>[1]]>> = {
  UpperLeg: ["hipFlexion", "hipExtension"],
  LowerLeg: ["kneeFlexion", "kneeExtension"],
  Foot: ["ankleDorsiflexion", "anklePlantarflexion"],
};

/** The axes of the shared skeleton from the parent to the child. */
function orderOf({ rotationOrder, twistPlacement }: IAutoMovieJointAxes): readonly AutoMovieClinicalAxis[] {
  if (rotationOrder === "flexion-abduction-twist") return ["flexion", "abduction", "twist"];
  return twistPlacement === "distal" ? ["abduction", "flexion", "twist"] : ["twist", "abduction", "flexion"];
}

/** Degrees by which the T-pose is turned about an axis where its clinical value is 0. */
function restAngle(bone: AutoMovieHumanoidBone, name: AutoMovieClinicalAxis): number {
  return AutoMovieGeometryJointRomOperations.prepareToRigAngle(AutoMovieHumanoidRestFrame[bone]?.[name])(0)!;
}
