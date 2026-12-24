import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase as Base,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointConstraint,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieMotionHumanJoints as Joints,
} from "@automovie/interface";

import { prepareStanceShin } from "../human-stance/prepareStanceShin";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { IFloorBearing } from "./IFloorBearing";
import type { IFloorRest } from "./IFloorRest";
import { prepareFloorLowest } from "./prepareFloorLowest";
import { squareLeg } from "./squareLeg";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const LEVEL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: Q.identity(),
};
const SEAT: IFloorBearing = { part: "seat", kind: "seat" };
const BACK: IFloorBearing = { part: "back", kind: "lie" };
const CHEST: IFloorBearing = { part: "chest", kind: "lie" };

/**
 * Prepare the floor postures of one figure from its lengths, solids and joint limits.
 *
 * The body kneels on its shins with the toes tucked, and folds its legs as far as
 * its own hips and knees do. A bent-knee seat has a square knee and a sole that
 * is level with the seat.
 *
 * @returns The posture, or the reason why the figure has none.
 */
export function prepareFloorRests(
  rig: IRig,
): (
  posture: Base.FloorPosture,
  legs?: AutoMovieHumanSide,
) => IFloorRest | string {
  const rest: IAutoMovieResolvedBones = rig.resolve!({
    skeleton: rig.skeleton!.id,
    root: null,
    joints: [],
  });
  function at(name: string): IAutoMovieVector3 | undefined {
    return rigSite(rig, rest, name)?.position;
  }
  function limit(bone: Bone): IAutoMovieJointConstraint | null {
    const joint = rig.skeleton!.bones.find(
      (item): boolean => item.bone === bone,
    );
    return joint ? Rom.readJointRomConstraint(bone, joint.constraint) : null;
  }

  /** Shins on the floor, the toes tucked where the foot has them. */
  function kneel(
    hip: number,
  ): { joints: Joints.Angles; bearings: IFloorBearing[] } {
    const joints: Joints.Angles = {};
    const bearings: IFloorBearing[] = [];
    for (const side of SIDES) {
      const bent = prepareStanceShin(rig, "knee" + suffix(side), true)?.flexion;
      joints[`${side}UpperLeg`] = [hip, 0, 0];
      joints[`${side}LowerLeg`] = [bent?.knee ?? 90, 0, 0];
      if (bent) {
        joints[`${side}Foot`] = [bent.ankle, 0, 0];
        joints[`${side}Toes`] = [bent.toe, 0, 0];
        bearings.push({
          part: `${side}Foot`,
          site: "toe" + suffix(side),
          kind: "plant",
        });
      }
      bearings.push({
        part: `${side}LowerLeg`,
        site: "knee" + suffix(side),
        kind: "bear",
        region: `knee${suffix(side)}`,
      });
    }
    return { joints, bearings };
  }
  function straight(hip: number): Joints.Angles {
    const joints: Joints.Angles = {};
    for (const side of SIDES) {
      joints[`${side}UpperLeg`] = [hip, 0, 0];
      joints[`${side}LowerLeg`] = [0, 0, 0];
      for (const bone of [`${side}Foot`, `${side}Toes`] as const)
        if (
        rig.parents.has(bone)
      )
        joints[bone] = [0, 0, 0];
    }
    return joints;
  }

  /** Both legs folded on the floor. `outer` points its shin away from the body. */
  function fold(outer: AutoMovieHumanSide | undefined): Joints.Angles | string {
    const joints: Joints.Angles = straight(0);
    const left: IAutoMovieVector3 | undefined = at("leftUpperLeg"), right: IAutoMovieVector3 | undefined = at("rightUpperLeg");
    if (!left || !right)
      return "The folded seat requires measured hips and knees.";
    const flex: number = Math.min(
      ...SIDES.map((side): number => limit(`${side}UpperLeg`)?.flexion?.max ?? 0),
    );
    for (const side of SIDES) {
      const knee: IAutoMovieVector3 | undefined = at(`${side}LowerLeg`);
      if (!knee) return "The folded seat requires measured hips and knees.";
      const hip: IAutoMovieVector3 = side === "left" ? left : right;
      const upper: IAutoMovieJointConstraint | null = limit(`${side}UpperLeg`);
      const bend: number | undefined = limit(`${side}LowerLeg`)?.flexion?.max;
      const thigh: number = V.distance(hip, knee);
      // The knees open by a hip width. An outer leg brings its knee to the midline.
      const angle: number = side === outer
        ? -Math.asin(Math.abs(hip.x) / thigh) / Q.DEG2RAD
        : Math.atan2(Math.abs(left.x - right.x), thigh) / Q.DEG2RAD;
      const twist: number | undefined = side === outer
        ? upper?.twist?.min
        : (upper?.twistFlexed?.max ?? upper?.twist?.max);
      if (!(flex > 0) || !bend || !twist || !upper?.abduction ||
          !(upper.abduction.min <= angle && angle <= upper.abduction.max))
        return "The folded seat requires mobile hips and knees.";
      joints[`${side}UpperLeg`] = [flex, angle, twist];
      // One shin lies in front of the other, so the rear knee folds fully.
      joints[`${side}LowerLeg`] =
        [side === outer ? 90 : outer === undefined && side === "left" ? bend : Math.min(bend, flex), 0, 0];
    }
    return joints;
  }

  /** Knees up, soles level with the seat, square knees. */
  function sit(): Joints.Angles | string {
    const joints: Joints.Angles = straight(0);
    const pelvis = prepareFloorLowest(
      rig,
      (bone: Bone): boolean => !/Arm|Hand|LowerLeg|Foot|Toes/.test(bone),
    );
    if (!pelvis) return "A seat on the floor requires the measured pelvis.";
    const folded: IAutoMovieResolvedBones = rig.resolve!({
      skeleton: rig.skeleton!.id,
      root: null,
      joints: SIDES.map((side) => ({
        bone: `${side}UpperLeg` as const,
        flexion: 90,
        abduction: 0,
        twist: 0,
      })),
    });
    for (const side of SIDES) {
      const hip = at(`${side}UpperLeg`), knee = at(`${side}LowerLeg`), ankle = at(`${side}Foot`), sole = at("sole" + suffix(side));
      if (!hip || !knee || !ankle || !sole)
        return "A seat on the floor requires measured legs.";
      const rise: number | undefined = squareLeg({
        hip,
        knee,
        ankle,
        sole,
        height: hip.y - pelvis(LEVEL, folded),
      });
      if (rise === undefined)
        return "A seat on the floor requires legs longer than the pelvis is deep.";
      joints[`${side}UpperLeg`] = [90 + rise / Q.DEG2RAD, 0, 0];
      joints[`${side}LowerLeg`] = [90, 0, 0];
      joints[`${side}Foot`] = [-rise / Q.DEG2RAD, 0, 0];
    }
    return joints;
  }

  return (
    posture: Base.FloorPosture,
    legs: AutoMovieHumanSide = "left",
  ): IFloorRest | string => {
    switch (posture) {
      case "kneel":
        return { pitch: 0, turn: 0, ...kneel(0) };
      case "quadruped": {
        const { joints, bearings } = kneel(90);
        for (const side of SIDES) {
          joints[`${side}UpperArm`] = [90, 0, 0];
          joints[`${side}Hand`] = [-90, 0, 0];
          bearings.push({
            part: `${side}Hand`,
            site: "palm" + suffix(side),
            kind: "bear",
            region: `palm${suffix(side)}`,
          });
        }
        return { pitch: 90, turn: 0, joints, bearings };
      }
      case "prone":
        return {
          pitch: 90,
          turn: 0,
          joints: straight(0),
          bearings: [CHEST],
        };
      case "supine":
        return {
          pitch: -90,
          turn: 0,
          joints: straight(0),
          bearings: [BACK],
        };
      case "lateralLeft":
        return {
          pitch: -90,
          turn: 90,
          joints: straight(0),
          bearings: [BACK],
        };
      case "lateralRight":
        return {
          pitch: -90,
          turn: -90,
          joints: straight(0),
          bearings: [BACK],
        };
      case "sitLong":
        return {
          pitch: 0,
          turn: 0,
          joints: straight(90),
          bearings: [SEAT],
        };
      case "sit": {
        const joints: Joints.Angles | string = sit();
        return typeof joints === "string" ? joints : { pitch: 0, turn: 0, joints, bearings: [SEAT,
          ...SIDES.map((side): IFloorBearing => ({ part: `${side}Foot`, site: "sole" + suffix(side), kind: "plant" }))] };
      }
      case "sitCrossed":
      case "sitSide": {
        // With the legs to the left, the left shin points out across the body.
        const joints: Joints.Angles | string = fold(
          posture === "sitSide" ? legs : undefined,
        );
        return typeof joints === "string"
          ? joints
          : { pitch: 0, turn: 0, joints, bearings: [SEAT] };
      }
    }
  };
}

function suffix(side: AutoMovieHumanSide): "Left" | "Right" {
  return side === "left" ? "Left" : "Right";
}
