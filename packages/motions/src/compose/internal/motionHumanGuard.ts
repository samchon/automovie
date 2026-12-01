import {
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/*
 * The fighting guard's two glove goals on a posture's trunk
 * (`AutoMovieMotionHumanGuard.hold`): both fists at their ear's height the same
 * short distance ahead of their jaw, the rear one outside its ear and the lead
 * one before its own shoulder; a boxing guard nearer, between jaw and ear
 * height.
 *
 * The guard of a striker who faces kicks as well as punches: the rear hand "as
 * if holding a phone to your ear and then pushed forward just in front of your
 * face", the front hand "at the same height" before its own shoulder (the
 * boxing and MMA guard; the Muay Thai guard's arms "projected out further" with
 * "nearly vertical forearms"). Each place answers a measured line of the staged
 * scenes on the average man (two equal guards, 0.99 m apart for a punch, 0.83 m
 * for a kick): a jab runs down the line at the face's height, so each glove
 * stands 0.06 m or more beside it; a rear straight passes the other's lead
 * glove where the line is 0.11 m from the head's centre line, so the lead glove
 * stands before its shoulder, 0.06 m outside it; a round kick's shin arrives at
 * the flank between 1.09 and 1.25 m, so the elbows hang above it only under
 * ear-high fists; and neither glove is carried beyond `near`, or the two guards
 * stand inside each other at the kick's range.
 *
 * The trunk is read once per posture by forward kinematics of the posture
 * without its limb goals, on the eight bones the places need.
 */
export namespace motionHumanGuard {
  /*
   * Prepares the guard of one body, lead and style.
   * Parameter body: The unchanged canonical body.
   * Parameter lead: The leading side.
   * Parameter style: The glove carriage; the open guard when absent.
   * Returns: Both arm goals on a posture's trunk.
   */
  export function prepare(
    body: IAutoMovieMotionHumanBody,
    lead: AutoMovieHumanSide,
    style?: IAutoMovieMotionHumanGuard.Style,
  ): (
    posture: IAutoMovieMotionHumanPosture,
  ) => Record<"leftArm" | "rightArm", IAutoMovieHumanLimbGoal> {
    const regions: IAutoMovieMotionHumanBody["surfaces"]["regions"] =
      body.surfaces.regions;
    const frames: IHumanPoseBones = preparePoseBones(
      body,
      new Set<AutoMovieHumanoidBone>([
        regions.face.bone,
        regions.jawLeft.bone,
        regions.jawRight.bone,
        regions.earLeft.bone,
        regions.earRight.bone,
        "leftUpperArm",
        "rightUpperArm",
      ]),
    );
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): Record<"leftArm" | "rightArm", IAutoMovieHumanLimbGoal> => {
      const read: IAutoMoviePoseResolution.Getter =
        prepareHumanPoseResolution();
      const pose: IAutoMoviePose = resolveHumanPosture(
        body,
        { ...posture, limbs: {} },
        undefined,
        undefined,
        read,
      ).pose;
      const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
        frames(pose, read());
      const forward: IAutoMovieVector3 = horizontal(
        AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaceNormal(
          regions.face,
          bones.get(regions.face.bone)!,
        ),
      );
      function goal(side: AutoMovieHumanSide): IAutoMovieHumanLimbGoal {
        const jaw: Omit<IAutoMovieHumanoidSurfaces.IPlaceResult, "forward"> = AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePointNormal(
          regions[side === "left" ? "jawLeft" : "jawRight"],
          bones.get(regions[side === "left" ? "jawLeft" : "jawRight"].bone)!,
        );
        const ear: IAutoMovieVector3 =
          AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePointNormal(
            regions[side === "left" ? "earLeft" : "earRight"],
            bones.get(regions[side === "left" ? "earLeft" : "earRight"].bone)!,
          ).point;
        const shoulder: IAutoMovieVector3 = bones.get(`${side}UpperArm`)!.worldPosition;
        const at: IAutoMovieVector3 = fist({
          jaw: jaw.point,
          outward: horizontal(jaw.normal),
          ear,
          shoulder,
          forward,
          forearmRadius: m.forearmRadius,
          forearm: m.forearm,
          leading: side === lead ? 1 : 0,
          boxing: style === "boxing",
        });
        const elbow: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          shoulder,
          AutoMovieEngineVector3.add(
            { x: 0, y: -0.8 * m.upperArm, z: 0 },
            AutoMovieEngineVector3.scale(forward, 0.5 * m.upperArm),
          ),
        );
        return glove(body, side, at, elbow);
      }
      return { leftArm: goal("left"), rightArm: goal("right") };
    };
  }

  /*
   * What a fist's place in the guard is read from.
   */
  export interface IFist {
    /*
     * The jaw's point on this side, world metres.
     */
    jaw: IAutoMovieVector3;

    /*
     * The jaw's horizontal outward, unit.
     */
    outward: IAutoMovieVector3;

    /*
     * The ear's point on this side, world metres.
     */
    ear: IAutoMovieVector3;

    /*
     * The shoulder, world metres.
     */
    shoulder: IAutoMovieVector3;

    /*
     * The face's horizontal forward, unit.
     */
    forward: IAutoMovieVector3;

    /*
     * The forearm's radius, metres.
     */
    forearmRadius: number;

    /*
     * The forearm, metres.
     */
    forearm: number;

    /*
     * How far this is the leading hand, 0 (rear) to 1 (lead).
     */
    leading: number;

    /*
     * Whether the guard is a boxing guard.
     */
    boxing: boolean;
  }

  /*
   * A guarding fist: a forearm's girth and a quarter forearm ahead of the jaw;
   * a rear hand at ear height a forearm radius outside the ear, a lead hand in
   * front of the shoulder, blended between; a boxing guard between jaw and ear
   * height, half a radius nearer, hugging the ear more the more it leads.
   * Parameter at: The face, the shoulder, the arm and the guard.
   * Returns: The fist, world metres.
   */
  export function fist(at: IFist): IAutoMovieVector3 {
    const near: number = 2 * at.forearmRadius + 0.25 * at.forearm;
    const outsideEar: number =
      at.boxing || at.leading < 1
        ? Math.max(
            0,
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.subtract(at.ear, at.jaw),
              at.outward,
            ),
          )
        : 0;
    const inFrontOfShoulder: number =
      !at.boxing && at.leading > 0
        ? AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(at.shoulder, at.jaw),
            at.outward,
          )
        : 0;
    const beside: number = at.boxing
      ? outsideEar + at.forearmRadius * (0.5 - at.leading)
      : inFrontOfShoulder * at.leading +
        (outsideEar + at.forearmRadius) * (1 - at.leading);
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        { ...at.jaw, y: at.boxing ? 0.5 * (at.ear.y + at.jaw.y) : at.ear.y },
        AutoMovieEngineVector3.scale(at.outward, beside),
      ),
      AutoMovieEngineVector3.scale(
        at.forward,
        at.boxing ? near - 0.5 * at.forearmRadius : near,
      ),
    );
  }

  /*
   * An arm goal that puts the fist's knuckles on a point with the elbow
   * bending toward a hint, the fist continuing the forearm: no wrist rotation
   * is imposed, and the wrist lies the fist socket's distance back along the
   * line from the hint to the point.
   * Parameter body: The body.
   * Parameter side: The arm.
   * Parameter at: Where the knuckles go, world metres.
   * Parameter elbow: Where the elbow bends toward, world metres.
   * Returns: The arm goal.
   */
  export function glove(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    at: IAutoMovieVector3,
    elbow: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal {
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(at, elbow),
    );
    const reach: number = AutoMovieEngineVector3.length(
      body.surfaces.sockets[side === "left" ? "fistLeft" : "fistRight"].point,
    );
    return {
      point: AutoMovieEngineVector3.subtract(at, AutoMovieEngineVector3.scale(along, reach)),
      bend: elbow,
    };
  }
}

/*
 * A vector's horizontal unit direction, +Z when it has no horizontal length.
 */
function horizontal(v: IAutoMovieVector3): IAutoMovieVector3 {
  const h: IAutoMovieVector3 = { x: v.x, y: 0, z: v.z };
  return AutoMovieEngineVector3.length(h) > 1e-9
    ? AutoMovieEngineVector3.normalize(h)
    : { x: 0, y: 0, z: 1 };
}
