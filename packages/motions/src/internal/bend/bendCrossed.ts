import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCorePhysics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { prepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { ZERO } from "../reference-frames/ZERO";
import { AHEAD } from "./AHEAD";
import { ALONG } from "./ALONG";
import { FLEXION } from "./FLEXION";
import type { IArm } from "./IArm";
import type { IForearms } from "./IForearms";
import type { IPlace } from "./IPlace";
import type { IPlacedArms } from "./IPlacedArms";
import { armBearingRadius } from "./armBearingRadius";
import { crossedArm } from "./crossedArm";
import { halve } from "./halve";
import { pole } from "./pole";
import { prepareBent } from "./prepareBent";
import { prepareOn } from "./prepareOn";
import { preparePlace } from "./preparePlace";
import { prepareWrist } from "./prepareWrist";

/**
 * Fold both arms across the chest: where each palm lies on the other upper
 * arm, and the elbow each arm bends toward, set together for a body.
 */
export function bendCrossed(
  context: IAutoMovieMotionHumanActionContext,
): Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionHumanBend.ICrossedArm>> {
  const body: IAutoMovieMotionHumanBody = context.body;
  const posture: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    ZERO,
    0,
  );
  const bones: IAutoMovieResolvedBones = preparePoseBones(body)(
    prepareResolveHumanPosture(body)(posture).pose,
  );
  const trunk: IAutoMovieMotionHumanColliders.IPlaced[] =
    prepareHumanColliderPlacement(body)(bones).filter(
    (segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
      segment.bone === "hips" ||
      segment.bone === "spine" ||
      segment.bone === "chest" ||
      segment.bone === "upperChest" ||
      segment.bone === "neck",
  );
  const left: IArm = crossedArm(body, bones, "left");
  const right: IArm = crossedArm(body, bones, "right");

  // The palms' move along the upper arms from `ALONG`: the right palm down
  // to the left elbow, the left palm up the right arm as far.
  const shift: number = (1 - ALONG) * Math.min(left.upper, right.upper);
  // The crossing track drives the relaxed socket because the fingers close
  // separately. Put the open palm's bearing plane on the other arm.
  function pad(side: AutoMovieHumanSide, arm: IArm): number {
    return AutoMovieCoreVector3.distance(
      arm.palm.point,
      prepareOffset(body, side, "palm", "flat")().point,
    );
  }
  const leftPlace: (elbow: IAutoMovieVector3) => IPlace = preparePlace(
    left,
    {
      ...right,
      radius: armBearingRadius(body, "right", ALONG * right.upper - shift),
    },
    right.shoulder,
    -shift,
    pad("left", left),
  );
  const rightPlace: (elbow: IAutoMovieVector3) => IPlace = preparePlace(
    right,
    {
      ...left,
      radius: armBearingRadius(body, "left", ALONG * left.upper + shift),
    },
    left.shoulder,
    shift,
    pad("right", right),
  );
  const leftWrist: (at: IPlace) => IAutoMovieVector3 = prepareWrist(left);
  const rightWrist: (at: IPlace) => IAutoMovieVector3 = prepareWrist(right);
  const leftBent: (
    wrist: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ) => IAutoMovieVector3 = prepareBent(left);
  const rightBent: (
    wrist: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ) => IAutoMovieVector3 = prepareBent(right);

  // Both arms at their forward hangs, each elbow placed in closed form for
  // the wrist its palm sets on the other arm.
  function placed(forward: { left: number; right: number }): IPlacedArms {
    const poles: IPlacedArms["elbows"] = {
      left: pole(left, forward.left),
      right: pole(right, forward.right),
    };
    let elbows: IPlacedArms["elbows"] = poles;
    let places: IPlacedArms["places"] = laid(elbows);
    // Each wrist moves with the other elbow by at most its share along that
    // arm, so the turns converge; the cap only guards the loop.
    for (let i: number = 0; i < 64; ++i) {
      const next: IPlacedArms["elbows"] = {
        left: leftBent(leftWrist(places.left), poles.left),
        right: rightBent(rightWrist(places.right), poles.right),
      };
      const moved: number = Math.max(
        0,
        AutoMovieCoreVector3.distance(next.left, elbows.left),
        AutoMovieCoreVector3.distance(next.right, elbows.right),
      );
      elbows = next;
      places = laid(elbows);
      if (moved <= AutoMovieCoreFilmTolerance.REFINEMENT) break;
    }
    return { elbows, places };

    // Each palm on the other upper arm as the elbows stand.
    function laid(at: IPlacedArms["elbows"]): IPlacedArms["places"] {
      return { left: leftPlace(at.right), right: rightPlace(at.left) };
    }
  }
  // The forearms' axes, elbow to wrist.
  function forearms(at: IPlacedArms): IForearms {
    return {
      left: [at.elbows.left, leftWrist(at.places.left)],
      right: [at.elbows.right, rightWrist(at.places.right)],
    };
  }
  const overlaps: ReturnType<
    typeof AutoMovieCoreMath.prepareSegmentSegmentDistanceBelow
  > = AutoMovieCoreMath.prepareSegmentSegmentDistanceBelow(
    left.forearm + right.forearm - AutoMovieCoreFilmTolerance.SELF,
  );
  // The left arm at a forward hang and the right arm hung forward by the
  // least more that leaves the forearms' axes their colliders' two reaches
  // apart less the skin's give, the right forearm in front, or as far
  // forward as an arm may hang. The reaches hold at any twist, so the elbows
  // set here are the ones the arms bend toward.
  function stacked(forward: number): IPlacedArms {
    const most: number = AHEAD * right.upper;
    function at(extra: number): IPlacedArms {
      return placed({
        left: forward,
        right: Math.min(most, forward + extra),
      });
    }
    return at(
      halve(0, Math.max(0, most - forward), (extra: number): boolean => {
        const axes: IForearms = forearms(at(extra));
        return overlaps(
          axes.left[0],
          axes.left[1],
          axes.right[0],
          axes.right[1],
        );
      }),
    );
  }
  // Only the forearms move through the forward search.
  const distances: ((a: IAutoMovieVector3, b: IAutoMovieVector3) => number)[] = [];
  for (const segment of trunk)
    for (const shape of segment.shapes)
      distances.push(
        AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape)(segment.pose),
      );
  // How far the nearer forearm's axis passes outside the trunk's colliders
  // by more than its own colliders' reach.
  function clearance(at: IPlacedArms): number {
    const axes: IForearms = forearms(at);
    let least: number = Infinity;
    for (const [axis, reach] of [
      [axes.left, left.forearm],
      [axes.right, right.forearm],
    ] as const)
      for (const distance of distances)
        least = Math.min(least, distance(axis[0], axis[1]) - reach);
    return least;
  }
  const forward: number = halve(
    left.upper * Math.sin((FLEXION * Math.PI) / 180),
    AHEAD * left.upper,
    (value: number): boolean =>
      clearance(stacked(value)) < AutoMovieCoreFilmTolerance.SELF,
  );
  const folded: IPlacedArms = stacked(forward);

  // Both palms' places are stated on the chest, the bone both shoulders hang
  // from, so each rides the trunk as the arms do and neither waits on the
  // other arm.
  const on: (
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieMotionFrameTarget = prepareOn(
    "chest",
    bones[AutoMovieCoreBoneIndex.chest]!,
  );
  return {
    left: {
      palm: on(folded.places.left.point, folded.places.left.frame),
      elbow: on(folded.elbows.left, IDENTITY),
    },
    right: {
      palm: on(folded.places.right.point, folded.places.right.frame),
      elbow: on(folded.elbows.right, IDENTITY),
    },
  };
}
