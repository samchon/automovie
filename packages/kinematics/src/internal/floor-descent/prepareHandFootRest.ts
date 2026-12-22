import {
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanJoints as Joints,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { type IRig, rigSite } from "../performance/retainedRigs";
import type { IFloorBearing } from "./IFloorBearing";
import type { IFloorRest } from "./IFloorRest";
import { squareLeg } from "./squareLeg";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** The triangle of a limb whose ends are `reach` apart: the angles at its first and its middle joint, radians. */
function triangle(first: number, second: number, reach: number): { base: number; middle: number } | undefined {
  const base: number = (first ** 2 + reach ** 2 - second ** 2) / (2 * first * reach);
  const middle: number = (first ** 2 + second ** 2 - reach ** 2) / (2 * first * second);
  return Math.abs(base) < 1 && Math.abs(middle) < 1 ? { base: Math.acos(base), middle: Math.acos(middle) } : undefined;
}

/**
 * Find the posture in which a figure bears on its hands and feet.
 *
 * The arms are upright, so they set the height of the shoulders. Face down the
 * trunk is level and each foot bears on its ball below the hip. Chest up the
 * pelvis has its stated height, the knees are square and the soles are flat. Both
 * come from the lengths of the limbs in closed form.
 *
 * @param up How a body with its chest up is held, or `undefined` face down.
 * @returns The posture, or the reason why the figure has none.
 */
export function prepareHandFootRest(rig: IRig, up?: { height: number; backbend: boolean }): IFloorRest | string {
  const rest: IAutoMovieResolvedBones = rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints: [] });
  function at(name: string): IAutoMovieVector3 | undefined {
    return rigSite(rig, rest, name)?.position;
  }
  function least(bone: "spine" | "chest"): number | undefined {
    const joint = rig.skeleton!.bones.find((item): boolean => item.bone === bone);
    return joint && Rom.readJointRomConstraint(bone, joint.constraint)?.flexion?.min;
  }
  const joints: Joints.Angles = {};
  const bearings: IFloorBearing[] = [];
  let pitch: number = 90;
  if (up?.backbend) {
    const spine: number | undefined = least("spine"), chest: number | undefined = least("chest");
    if (spine === undefined || chest === undefined || spine >= 0 || chest >= 0) return "The spine of the figure does not bend back.";
    joints.spine = [spine, 0, 0];
    joints.chest = [chest, 0, 0];
  }
  for (const side of SIDES) {
    const suffix: string = side === "left" ? "Left" : "Right";
    const shoulder: IAutoMovieVector3 | undefined = at(`${side}UpperArm`), elbow: IAutoMovieVector3 | undefined = at(`${side}LowerArm`);
    const wrist: IAutoMovieVector3 | undefined = at(`${side}Hand`);
    const hip: IAutoMovieVector3 | undefined = at(`${side}UpperLeg`), knee: IAutoMovieVector3 | undefined = at(`${side}LowerLeg`);
    const foot: IAutoMovieVector3 | undefined = at((up ? "sole" : "ball") + suffix);
    if (!shoulder || !elbow || !wrist || !hip || !knee || !foot) return "The crawl requires measured arms, legs and feet.";
    // A flat palm with a square wrist puts the wrist at the floor but for the flesh of the hand, which the solve adds.
    const arm: number = V.distance(shoulder, elbow) + V.distance(elbow, wrist);
    bearings.push({ part: `${side}Hand`, site: "palm" + suffix, kind: "bear", region: `palm${suffix as "Left" | "Right"}` });
    if (up) {
      const ankle: IAutoMovieVector3 | undefined = at(`${side}Foot`);
      const lean: number | undefined = ankle && squareLeg({ hip, knee, ankle, sole: foot, height: up.height });
      const rise: number = (arm - up.height) / (shoulder.y - hip.y);
      if (lean === undefined || !(Math.abs(rise) < 1)) return "The stated height of the pelvis is out of the reach of the limbs.";
      const back: number = 90 - Math.asin(rise) / Q.DEG2RAD;
      const e: number = lean / Q.DEG2RAD;
      pitch = -back;
      joints[`${side}UpperLeg`] = [90 + e - back, 0, 0];
      joints[`${side}LowerLeg`] = [90, 0, 0];
      joints[`${side}Foot`] = [-e, 0, 0];
      joints[`${side}UpperArm`] = [-back, 0, 0];
      bearings.push({ part: `${side}Foot`, site: "sole" + suffix, kind: "plant" });
    } else {
      // The hip is as high as the shoulder. The lower leg and its foot are one link to the ball.
      const thigh: IAutoMovieVector3 = V.subtract(knee, hip), link: IAutoMovieVector3 = V.subtract(foot, knee);
      const bent = triangle(V.length(thigh), V.length(link), arm);
      if (!bent) return "The legs do not reach the floor below a level trunk.";
      // Neither link hangs straight down at rest.
      const lean: number = Math.atan2(thigh.z, -thigh.y), ahead: number = Math.atan2(link.z, -link.y);
      joints[`${side}UpperLeg`] = [90 + (bent.base - lean) / Q.DEG2RAD, 0, 0];
      joints[`${side}LowerLeg`] = [(Math.PI - bent.middle + ahead - lean) / Q.DEG2RAD, 0, 0];
      joints[`${side}Foot`] = [0, 0, 0];
      joints[`${side}UpperArm`] = [90, 0, 0];
      bearings.push({ part: `${side}Foot`, site: "ball" + suffix, kind: "plant" });
    }
    joints[`${side}LowerArm`] = [0, 0, 0];
    joints[`${side}Hand`] = [-90, 0, 0];
  }
  return { pitch, turn: 0, joints, bearings };
}
