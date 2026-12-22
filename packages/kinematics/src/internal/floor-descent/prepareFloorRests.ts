import {
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  AutoMovieHumanSide,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieMotionHumanJoints as Joints,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareStanceShin } from "../human-stance/prepareStanceShin";
import { type IRig, rigSite } from "../performance/retainedRigs";
import type { IFloorBearing } from "./IFloorBearing";
import type { IFloorRest } from "./IFloorRest";
import { floorSite } from "./floorSite";
import { prepareFloorLowest } from "./prepareFloorLowest";
import { squareLeg } from "./squareLeg";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const LEVEL = Q.identity();

function suffix(side: AutoMovieHumanSide): "Left" | "Right" {
  return side === "left" ? "Left" : "Right";
}

/**
 * Prepare the floor postures of one figure from its lengths, solids and joint limits.
 *
 * The body kneels on its shins with the toes tucked, and folds its legs as far as
 * its own hips and knees do. A bent-knee seat has a square knee and a sole that
 * is level with the seat.
 *
 * @returns The posture, or the reason why the figure has none.
 */
export function prepareFloorRests(rig: IRig): (posture: Base.FloorPosture, legs?: AutoMovieHumanSide) => IFloorRest | string {
  const rest: IAutoMovieResolvedBones = rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints: [] });
  function at(name: string): IAutoMovieVector3 | undefined {
    return rigSite(rig, rest, name)?.position;
  }
  function limit(bone: Bone): IAutoMovieJointConstraint | null {
    const joint = rig.skeleton!.bones.find((item): boolean => item.bone === bone);
    return joint ? Rom.readJointRomConstraint(bone, joint.constraint) : null;
  }
  function site(name: string, ...stands: readonly string[]): string {
    return [name, ...stands].find((item: string): boolean => floorSite(rig, item) !== undefined) ?? name;
  }
  const seat: IFloorBearing = { part: "seat", site: site("seat", "hips"), kind: "seat" };
  const back: IFloorBearing = { part: "back", site: site("back", "chest"), kind: "lie" };
  const chest: IFloorBearing = { part: "chest", site: site("sternum", "chest"), kind: "lie" };
  const soles: readonly IFloorBearing[] = SIDES.map((side: AutoMovieHumanSide): IFloorBearing =>
    ({ part: `${side}Foot`, site: "sole" + suffix(side), kind: "plant" }));

  /** Shins on the floor, the toes tucked where the foot has them. */
  function kneel(hip: number): { joints: Joints.Angles; bearings: IFloorBearing[] } {
    const joints: Joints.Angles = {};
    const bearings: IFloorBearing[] = [];
    for (const side of SIDES) {
      const bent = prepareStanceShin(rig, "knee" + suffix(side), true)?.flexion;
      joints[`${side}UpperLeg`] = [hip, 0, 0];
      joints[`${side}LowerLeg`] = [bent?.knee ?? 90, 0, 0];
      if (bent) {
        joints[`${side}Foot`] = [bent.ankle, 0, 0];
        joints[`${side}Toes`] = [bent.toe, 0, 0];
        bearings.push({ part: `${side}Foot`, site: "toe" + suffix(side), kind: "plant" });
      }
      bearings.push({ part: `${side}LowerLeg`, site: site("knee" + suffix(side), `${side}LowerLeg`), kind: "bear",
        region: `knee${suffix(side)}` });
    }
    return { joints, bearings };
  }
  function legsStraight(hip: number): Joints.Angles {
    return Object.fromEntries(SIDES.flatMap((side): [Bone, readonly [number, number, number]][] => [
      [`${side}UpperLeg`, [hip, 0, 0]], [`${side}LowerLeg`, [0, 0, 0]], [`${side}Foot`, [0, 0, 0]], [`${side}Toes`, [0, 0, 0]],
    ]).filter(([bone]): boolean => rig.parents.has(bone))) as Joints.Angles;
  }

  /** Both legs folded on the floor. `outer` points its shin away from the body. */
  function fold(outer: AutoMovieHumanSide | undefined): Joints.Angles | string {
    const joints: Joints.Angles = legsStraight(0);
    const hip: Record<AutoMovieHumanSide, IAutoMovieVector3 | undefined> = { left: at("leftUpperLeg"), right: at("rightUpperLeg") };
    const flexions: readonly number[] = SIDES.flatMap((side): number | readonly number[] => limit(`${side}UpperLeg`)?.flexion?.max ?? []);
    if (flexions.length < SIDES.length) return "The folded seat requires mobile hips and knees.";
    const flex: number = Math.min(...flexions);
    for (const [i, side] of SIDES.entries()) {
      const knee: IAutoMovieVector3 | undefined = at(`${side}LowerLeg`);
      const upper: IAutoMovieJointConstraint | null = limit(`${side}UpperLeg`);
      const bend: number | undefined = limit(`${side}LowerLeg`)?.flexion?.max;
      if (!hip.left || !hip.right || !knee) return "The folded seat requires measured hips and knees.";
      const thigh: number = V.distance(hip[side]!, knee);
      // The knees open by a hip width. An outer leg brings its knee to the midline.
      const angle: number = side === outer ? -Math.asin(Math.abs(hip[side]!.x) / thigh) / Q.DEG2RAD
        : Math.atan2(Math.abs(hip.left.x - hip.right.x), thigh) / Q.DEG2RAD;
      const twist: number | undefined = side === outer ? upper?.twist?.min : upper?.twistFlexed?.max ?? upper?.twist?.max;
      if (!(flex > 0) || !bend || !twist) return "The folded seat requires mobile hips and knees.";
      joints[`${side}UpperLeg`] = [flex, angle, twist];
      // One shin lies in front of the other, so the rear knee folds fully.
      joints[`${side}LowerLeg`] = [side === outer ? 90 : outer === undefined && i === 0 ? bend : Math.min(bend, flex), 0, 0];
    }
    return joints;
  }

  /** Knees up, soles level with the seat, square knees. */
  function sit(): Joints.Angles | string {
    const joints: Joints.Angles = legsStraight(0);
    const pelvis = prepareFloorLowest(rig, [seat, ...soles], false);
    if (!pelvis) return "A seat on the floor requires the measured pelvis.";
    const folded: IAutoMovieResolvedBones = rig.resolve!({ skeleton: rig.skeleton!.id, root: null,
      joints: SIDES.map((side) => ({ bone: `${side}UpperLeg`, flexion: 90, abduction: 0, twist: 0 })) });
    for (const side of SIDES) {
      const knee: IAutoMovieVector3 | undefined = at(`${side}LowerLeg`), sole: IAutoMovieVector3 | undefined = at("sole" + suffix(side));
      const hip: IAutoMovieVector3 | undefined = at(`${side}UpperLeg`), ankle: IAutoMovieVector3 | undefined = at(`${side}Foot`);
      if (!knee || !sole || !hip || !ankle) return "A seat on the floor requires measured legs.";
      const e: number | undefined = squareLeg({ hip, knee, ankle, sole, height: hip.y - pelvis(folded, LEVEL) });
      if (e === undefined) return "A seat on the floor requires legs longer than the pelvis is deep.";
      joints[`${side}UpperLeg`] = [90 + e / Q.DEG2RAD, 0, 0];
      joints[`${side}LowerLeg`] = [90, 0, 0];
      joints[`${side}Foot`] = [-e / Q.DEG2RAD, 0, 0];
    }
    return joints;
  }

  return (posture: Base.FloorPosture, legs: AutoMovieHumanSide = "left"): IFloorRest | string => {
    switch (posture) {
      case "kneel": return { pitch: 0, turn: 0, ...kneel(0) };
      case "quadruped": {
        const { joints, bearings } = kneel(90);
        for (const side of SIDES) {
          joints[`${side}UpperArm`] = [90, 0, 0];
          joints[`${side}Hand`] = [-90, 0, 0];
          bearings.push({ part: `${side}Hand`, site: "palm" + suffix(side), kind: "bear", region: `palm${suffix(side)}` });
        }
        return { pitch: 90, turn: 0, joints, bearings };
      }
      case "prone": return { pitch: 90, turn: 0, joints: legsStraight(0), bearings: [chest] };
      case "supine": return { pitch: -90, turn: 0, joints: legsStraight(0), bearings: [back] };
      case "lateralLeft": return { pitch: -90, turn: 90, joints: legsStraight(0), bearings: [back] };
      case "lateralRight": return { pitch: -90, turn: -90, joints: legsStraight(0), bearings: [back] };
      case "sitLong": return { pitch: 0, turn: 0, joints: legsStraight(90), bearings: [seat] };
      case "sit": {
        const joints: Joints.Angles | string = sit();
        return typeof joints === "string" ? joints : { pitch: 0, turn: 0, joints, bearings: [seat, ...soles] };
      }
      case "sitCrossed": case "sitSide": {
        // With the legs to the left, the left shin points out across the body.
        const joints: Joints.Angles | string = fold(posture === "sitSide" ? legs : undefined);
        return typeof joints === "string" ? joints : { pitch: 0, turn: 0, joints, bearings: [seat] };
      }
    }
  };
}
