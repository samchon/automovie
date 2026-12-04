import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { prepareHumanRangeDegrees } from "../../../reach-range/prepareHumanRangeDegrees";
import { prepareHumanRangeLimit } from "../../../reach-range/prepareHumanRangeLimit";
import {
  prepareHumanColliderMinima,
} from "../../../collider-placement/bounds/prepareHumanColliderMinima";
import { prepareStrikingTrunkBones } from "../../../striking-body/prepareStrikingTrunkBones";
import { ANGLES } from "./ANGLES";
import type { IKnockdownFloorFit } from "./IKnockdownFloorFit";
import type { IKnockdownFloorFold } from "./IKnockdownFloorFold";
import { foldPosture } from "./foldPosture";
import { prepareKnockdownFloorFold } from "./prepareKnockdownFloorFold";

/**
 * Fit the original knee, upper-arm and elbow floor contacts by bisection.
 * Parameter body: The body.
 * Parameter landed: The roll-back share when the seat lands.
 * Returns: The fitted angles, degrees.
 */
export function fitKnockdownFloor(body: IAutoMovieMotionHumanBody, landed: number): IKnockdownFloorFit {
  const projection: IAutoMovieMotionHumanPosture.Projection = body.projection;
  // The colliders once each, in the order they first stand.
  const colliders: AutoMovieHumanoidBone[] = [
    ...body.colliders.bones,
  ].filter(
    (
      value: AutoMovieHumanoidBone,
      at: number,
      list: readonly AutoMovieHumanoidBone[],
    ): boolean => list.indexOf(value) === at,
  );
  function prepare(
    part: (bone: string) => boolean,
    support: (bone: string) => boolean,
  ): (folded: IKnockdownFloorFold) => number {
    const parts: AutoMovieHumanoidBone[] = colliders.filter(part);
    const supports: AutoMovieHumanoidBone[] = colliders.filter(support);
    const requested: AutoMovieHumanoidBone[] = colliders.filter(
      (bone: AutoMovieHumanoidBone): boolean =>
        part(bone) || support(bone),
    );
    const trunk: ReturnType<typeof prepareStrikingTrunkBones> =
      prepareStrikingTrunkBones(body, requested);
    const minimum: ReturnType<typeof prepareHumanColliderMinima> =
      prepareHumanColliderMinima(body, [parts, supports]);
    return (folded: IKnockdownFloorFold): number => {
      const bounds: number[] = minimum(
        trunk(foldPosture(folded), projection),
      );
      return bounds[0]! - bounds[1]!;
    };
  }
  const knees: ReturnType<typeof prepare> = prepare(SHANK, SEAT);
  const arms: ReturnType<typeof prepare> = prepare(UPPER_ARM, BODY);
  const elbows: ReturnType<typeof prepare> = prepare(FOREARM, BODY);

  // Positive at above, falling toward below, as in the original fit.
  function solve(
    above: number,
    below: number,
    of: (value: number) => number,
  ): number {
    if (of(above) <= 0) return above;
    if (of(below) >= 0) return below;
    let high: number = above;
    let low: number = below;
    for (let i: number = 0; i < 16; ++i) {
      const mid: number = (high + low) / 2;
      if (of(mid) > 0) high = mid;
      else low = mid;
    }
    return (high + low) / 2;
  }
  const fitted: IKnockdownFloorFit = { knee: 0, arm: ANGLES.lift, elbow: 0 };
  fitted.knee = solve(
    0,
    prepareHumanRangeDegrees("leftLowerLeg", "flexion")("full"),
    (knee: number): number =>
      knees(prepareKnockdownFloorFold({ ...fitted, knee })(1, landed)),
  );
  fitted.arm = solve(
    ANGLES.lift,
    prepareHumanRangeLimit("leftUpperArm")("extension") ?? 0,
    (arm: number): number => arms(prepareKnockdownFloorFold({ ...fitted, arm })(1, 1)),
  );

  // Flexion raises the forearm, so the elbow's bracket runs from 90 to zero.
  fitted.elbow = solve(90, 0, (elbow: number): number =>
    elbows(prepareKnockdownFloorFold({ ...fitted, elbow })(1, 1)),
  );
  return fitted;
}

/*
 * The seat's pelvis and thigh shapes.
 */
function SEAT(bone: string): boolean {
  return bone === "hips" || bone.endsWith("UpperLeg");
}

/*
 * Shapes below the knee.
 */
function SHANK(bone: string): boolean {
  return /(LowerLeg|Foot|Toes)$/.test(bone);
}

/*
 * Upper-arm shapes.
 */
function UPPER_ARM(bone: string): boolean {
  return bone.endsWith("UpperArm");
}

/*
 * Shapes below the elbow.
 */
function FOREARM(bone: string): boolean {
  return /(LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/.test(bone);
}

/*
 * All shapes outside the arms.
 */
function BODY(bone: string): boolean {
  return !UPPER_ARM(bone) && !FOREARM(bone);
}
