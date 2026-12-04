import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSwivelBound,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { HUMAN_DRINKING_ARM_ABDUCTION } from "../touch-placement/drinking/HUMAN_DRINKING_ARM_ABDUCTION";
import { HUMAN_DRINKING_ARM_FLEXION } from "../touch-placement/drinking/HUMAN_DRINKING_ARM_FLEXION";
import type { IHumanDrinkingSwivelRanged } from "../touch-placement/drinking/IHumanDrinkingSwivelRanged";
import { prepareHumanSwivelBoundAdmits } from "../limb-swivel/prepareHumanSwivelBoundAdmits";
import { prepareHumanSwivelBoundBounded } from "../limb-swivel/prepareHumanSwivelBoundBounded";

/*
 * The drinking range's two readers on one posture's arm (`IRanged`), the
 * trunk solved and the four bounds built once for both.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: The stage of the posture the arm is solved on, that returns the hint
 * and the admission.
 */
export function prepareHumanDrinkingSwivelRanged(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IHumanDrinkingSwivelRanged {
  const requested: readonly AutoMovieHumanoidBone[] =
    side === "left"
      ? ["leftUpperArm", "leftLowerArm", "leftHand", "leftUpperLeg"]
      : ["rightUpperArm", "rightLowerArm", "rightHand", "rightUpperLeg"];
  const [upperArm, lowerArm, hand, upperLeg] = requested.map(
    (bone: AutoMovieHumanoidBone): number => AutoMovieEngineBoneIndex[bone],
  ) as [number, number, number, number];
  const posed: IHumanPoseBones = preparePoseBones(body, requested);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const flexed: ReturnType<typeof prepareNormals> = prepareNormals(
    HUMAN_DRINKING_ARM_FLEXION,
    up,
  );
  const abducted: ReturnType<typeof prepareNormals> = prepareNormals(
    HUMAN_DRINKING_ARM_ABDUCTION,
    up,
  );
  return (posture: IAutoMovieMotionHumanPosture): IHumanDrinkingSwivelRanged => {
    const bones: IAutoMovieResolvedBones = posed(
      resolve({ ...posture, limbs: {} }).pose,
    );
    const shoulder: IAutoMovieVector3 = bones[upperArm]!.worldPosition;
    const hip: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      bones[upperLeg]!.worldPosition,
      shoulder,
    );
    const elbow: IAutoMovieVector3 = bones[lowerArm]!.worldPosition;
    const of: IAutoMovieMotionHumanSwivelBound.IArm = {
      shoulder,
      upper: AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(elbow, shoulder),
      ),
      lower: AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(bones[hand]!.worldPosition, elbow),
      ),
    };
    const heading: number = (posture.yaw * Math.PI) / 180;
    const bounds: IAutoMovieMotionHumanSwivelBound.IHalfPlane[] = [
      ...flexed(hip, { x: Math.sin(heading), y: 0, z: Math.cos(heading) }),
      ...abducted(hip, { x: Math.cos(heading), y: 0, z: -Math.sin(heading) }),
    ].map(
      (
        normal: IAutoMovieVector3,
      ): IAutoMovieMotionHumanSwivelBound.IHalfPlane => ({
        normal,
        point: shoulder,
        margin: 0,
      }),
    );
    return {
      hint: prepareHumanSwivelBoundBounded(of, bounds),
      admits: prepareHumanSwivelBoundAdmits(of, bounds),
    };
  };
}

/*
 * A bound's two inward normals, as world directions whose dot with the
 * shoulder-to-elbow vector is its projected normal's dot: from the hip's offset
 * from the shoulder and the bound's plane direction.
 */
function prepareNormals(
  bound: number,
  up: IAutoMovieVector3,
): (hip: IAutoMovieVector3, along: IAutoMovieVector3) => IAutoMovieVector3[] {
  const b: number = (bound * Math.PI) / 180;
  const p: (h: readonly [number, number]) => [number, number] = prepareTurn(b);
  const q: (h: readonly [number, number]) => [number, number] = prepareTurn(-b);
  return (hip: IAutoMovieVector3, along: IAutoMovieVector3): IAutoMovieVector3[] => {
    const h: readonly [number, number] = [
      AutoMovieEngineVector3.dot(hip, along),
      AutoMovieEngineVector3.dot(hip, up),
    ];
    if (Math.hypot(...h) <= 1e-9) return [];
    const forth: [number, number] = p(h);
    const back: [number, number] = q(h);
    const sides: [number, number][] = [
      [forth[1], -forth[0]],
      [-back[1], back[0]],
    ];
    return sides.map(([x, y]: [number, number]): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(along, x),
        AutoMovieEngineVector3.scale(up, y),
      ),
    );
  };
}

/*
 * A plane direction turned by an angle, radians.
 */
function prepareTurn(
  by: number,
): (h: readonly [number, number]) => [number, number] {
  const cos: number = Math.cos(by);
  const sin: number = Math.sin(by);
  return (h: readonly [number, number]): [number, number] => [
    h[0] * cos - h[1] * sin,
    h[0] * sin + h[1] * cos,
  ];
}
