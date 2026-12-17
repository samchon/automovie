import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePickUpPostureShoulder } from "../prop-handling/preparePickUpPostureShoulder";
import type { IWardrobeFootHandEnvelope } from "./prepare-wardrobe-foot-hand-envelope/IWardrobeFootHandEnvelope";

/**
 * Pivot a precision wall pinch about its thumb-index contact normal toward the
 * working shoulder while keeping every hand and digit collider above the shoe
 * sole plane.
 *
 * Two opposing pads pinching a flat heel counter retain one rotational degree
 * of freedom about the wall normal through the pinch point (Salisbury 1982;
 * Cutkosky 1989; RAI `0c7b94c`, `src/KOMO/manipTools.cpp:ManipulationHelper::grasp_box`,
 * MIT). Turning the wrist toward the seated shoulder aligns the hand with the
 * downward forearm and raises the wrist into floor reach without sliding off
 * the rim or entering the wall.
 */
export function prepareWardrobeFootPinchRoll(
  context: IAutoMovieMotionHumanActionContext<object>,
  hand: AutoMovieHumanSide,
  pinch: IAutoMovieAffordance,
  handEnvelope: Pick<IWardrobeFootHandEnvelope, "lowest">,
): (
  shoe: IAutoMovieRigidTransform,
  support: IAutoMovieMotionHumanPosture,
  wrist: IAutoMovieMotionHumanHand.IWrist,
  groundY?: number,
) => IAutoMovieMotionHumanHand.IWrist {
  const shoulderOf: ReturnType<typeof preparePickUpPostureShoulder> =
    preparePickUpPostureShoulder(context, hand);
  const normalLocal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    pinch.frame.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const floorClearance: number = AutoMovieCoreFilmTolerance.RIGID;
  return (
    shoe: IAutoMovieRigidTransform,
    support: IAutoMovieMotionHumanPosture,
    wrist: IAutoMovieMotionHumanHand.IWrist,
    groundY: number = shoe.position.y,
  ): IAutoMovieMotionHumanHand.IWrist => {
    const pivot: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(
      shoe,
    )(pinch.frame.translation);
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreQuaternion.rotateVector(shoe.rotation, normalLocal),
    );
    const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      wrist.point,
      pivot,
    );
    const radial: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      offset,
      axis,
      -AutoMovieCoreVector3.dot(offset, axis),
    );
    const radius: number = AutoMovieCoreVector3.length(radial);
    if (radius <= 1e-9) return wrist;
    const toShoulder: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      shoulderOf(support),
      pivot,
    );
    const target: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      toShoulder,
      axis,
      -AutoMovieCoreVector3.dot(toShoulder, axis),
    );
    const targetLength: number = AutoMovieCoreVector3.length(target);
    if (targetLength <= 1e-9) return wrist;
    const unitRadial: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      radial,
      1 / radius,
    );
    const unitTarget: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      target,
      1 / targetLength,
    );
    const raw: number =
      (180 / Math.PI) *
      Math.atan2(
        AutoMovieCoreVector3.dot(
          axis,
          AutoMovieCoreVector3.cross(unitRadial, unitTarget),
        ),
        AutoMovieCoreVector3.dot(unitRadial, unitTarget),
      );
    const desired: number = Math.max(
      -PINCH_PIVOT_LIMIT,
      Math.min(PINCH_PIVOT_LIMIT, raw),
    );
    if (Math.abs(desired) <= AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE)
      return wrist;
    const turn: ReturnType<typeof AutoMovieCoreQuaternion.prepareAxisAngle> =
      AutoMovieCoreQuaternion.prepareAxisAngle(axis);
    function turnedAt(degrees: number): IAutoMovieMotionHumanHand.IWrist {
      const spin: IAutoMovieQuaternion = turn(degrees);
      return {
        point: AutoMovieCoreVector3.add(
          pivot,
          AutoMovieCoreQuaternion.rotateVector(spin, offset),
        ),
        rotation: AutoMovieCoreQuaternion.normalize(
          AutoMovieCoreQuaternion.multiply(spin, wrist.rotation),
        ),
      };
    }
    const floor: number = groundY + floorClearance;
    function clearsFloor(degrees: number): boolean {
      const candidate: IAutoMovieMotionHumanHand.IWrist = turnedAt(degrees);
      return candidate.point.y + handEnvelope.lowest(candidate.rotation) >=
        floor;
    }
    if (clearsFloor(desired)) return turnedAt(desired);
    if (!clearsFloor(0)) return wrist;
    const admitted: number = AutoMovieCoreMath.bracketedBisection(
      clearsFloor,
      0,
      desired,
      AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE,
      "lower",
    );
    return admitted === 0 ? wrist : turnedAt(admitted);
  };
}

/** Maximum pinch-normal pivot from the declared wall attitude, degrees. */
const PINCH_PIVOT_LIMIT: number = 75;
