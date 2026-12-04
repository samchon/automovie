import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGuard,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import type { IHumanGuardFist } from "../guard-pose/IHumanGuardFist";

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
/*
 * Prepares the guard of one body, lead and style.
 * Parameter body: The unchanged canonical body.
 * Parameter lead: The leading side.
 * Parameter style: The glove carriage; the open guard when absent.
 * Returns: Both arm goals on a posture's trunk.
 */
export function prepareHumanGuard(
  body: IAutoMovieMotionHumanBody,
  lead: AutoMovieHumanSide,
  style?: IAutoMovieMotionHumanGuard.Style,
): (
  posture: IAutoMovieMotionHumanPosture,
) => Record<"leftArm" | "rightArm", IAutoMovieHumanLimbGoal> {
  const regions: IAutoMovieMotionHumanBody["surfaces"]["regions"] =
    body.surfaces.regions;
  const frames: IHumanPoseBones = preparePoseBones(body, [
    regions.face.bone,
    regions.jawLeft.bone,
    regions.jawRight.bone,
    regions.earLeft.bone,
    regions.earRight.bone,
    "leftUpperArm",
    "rightUpperArm",
  ]);
  const face: number = AutoMovieEngineBoneIndex[regions.face.bone];
  const looking: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfaceNormal
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfaceNormal(
    regions.face,
  );
  const left: IArm = prepareArm(body, "left", lead, style);
  const right: IArm = prepareArm(body, "right", lead, style);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): Record<"leftArm" | "rightArm", IAutoMovieHumanLimbGoal> => {
    const pose: IAutoMoviePose = resolve({ ...posture, limbs: {} }).pose;
    const bones: IAutoMovieResolvedBones = frames(pose);
    const forward: IAutoMovieVector3 = horizontal(looking(bones[face]!));
    return { leftArm: left(bones, forward), rightArm: right(bones, forward) };
  };
}

/* An arm's goal on the posed bones, the face looking along `forward`. */
type IArm = (
  bones: IAutoMovieResolvedBones,
  forward: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal;

/*
 * Prepare one arm of the guard: its fist's place and its glove's goal, the
 * elbow hanging below and ahead of the shoulder.
 */
function prepareArm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  lead: AutoMovieHumanSide,
  style: IAutoMovieMotionHumanGuard.Style | undefined,
): IArm {
  const left: boolean = side === "left";
  const outside: number = left ? 1 : -1;
  const { regions, sockets } = body.surfaces;
  const { upperArm, forearm, forearmRadius } = body.measure;
  const jaw: IAutoMovieHumanoidSurfaces.IFrame = left
    ? regions.jawLeft
    : regions.jawRight;
  const ear: IAutoMovieHumanoidSurfaces.IFrame = left
    ? regions.earLeft
    : regions.earRight;
  const jawBone: number = AutoMovieEngineBoneIndex[jaw.bone];
  const earBone: number = AutoMovieEngineBoneIndex[ear.bone];
  const shoulderBone: number = left
    ? AutoMovieEngineBoneIndex.leftUpperArm
    : AutoMovieEngineBoneIndex.rightUpperArm;
  const fist: IFist = prepareHumanGuardFist({
    forearmRadius,
    forearm,
    leading: side === lead ? 1 : 0,
    boxing: style === "boxing",
  });
  const glove: IGlove = prepareHumanGuardGlove(
    (left ? sockets.fistLeft : sockets.fistRight).point,
  );
  const drop: IAutoMovieVector3 = { x: 0, y: -0.8 * upperArm, z: 0 };
  const ahead: number = 0.5 * upperArm;
  const jawAt: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    jaw,
  );
  const earAt: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    ear,
  );
  return (
    bones: IAutoMovieResolvedBones,
    forward: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal => {
    const shoulder: IAutoMovieVector3 = bones[shoulderBone]!.worldPosition;
    const knuckles: IAutoMovieVector3 = fist({
      jaw: jawAt(bones[jawBone]!),
      outward: { x: outside * forward.z, y: 0, z: -outside * forward.x },
      ear: earAt(bones[earBone]!),
      shoulder,
      forward,
    });
    return glove(
      knuckles,
      AutoMovieEngineVector3.add(
        shoulder,
        AutoMovieEngineVector3.add(
          drop,
          AutoMovieEngineVector3.scale(forward, ahead),
        ),
      ),
    );
  };
}

/* A guarding fist's place from the face and the shoulder. */
type IFist = (
  at: Pick<
    IHumanGuardFist,
    "jaw" | "outward" | "ear" | "shoulder" | "forward"
  >,
) => IAutoMovieVector3;

/*
 * Prepare a guarding fist: a forearm's girth and a quarter forearm ahead of the
 * jaw; a rear hand at ear height a forearm radius outside the ear, a lead hand
 * in front of the shoulder, blended between; a boxing guard between jaw and ear
 * height, half a radius nearer, hugging the ear more the more it leads.
 * Parameter guard: The arm and the guard.
 * Returns: The reader of the fist, world metres, from the face and the
 * shoulder.
 */
function prepareHumanGuardFist(
  guard: Pick<
    IHumanGuardFist,
    "forearmRadius" | "forearm" | "leading" | "boxing"
  >,
): IFist {
  const { forearmRadius, leading, boxing } = guard;
  const ahead: number = 2 * forearmRadius + 0.25 * guard.forearm;
  const near: number = boxing ? ahead - 0.5 * forearmRadius : ahead;
  const beforeShoulder: boolean = !boxing && leading > 0;
  const hug: number = forearmRadius * (0.5 - leading);
  const trailing: number = 1 - leading;
  return ({ jaw, outward, ear, shoulder, forward }): IAutoMovieVector3 => {
    const outsideEar: number = Math.max(
      0,
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(ear, jaw),
        outward,
      ),
    );
    const inFrontOfShoulder: number = beforeShoulder
      ? AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(shoulder, jaw),
          outward,
        )
      : 0;
    // A turned shoulder can fall inside the head's silhouette. Keep the
    // lead glove at least one forearm radius beyond the ear in an open guard.
    const beside: number = boxing
      ? outsideEar + hug
      : Math.max(inFrontOfShoulder, outsideEar + forearmRadius) * leading +
        (outsideEar + forearmRadius) * trailing;
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        { ...jaw, y: boxing ? 0.5 * (ear.y + jaw.y) : ear.y },
        AutoMovieEngineVector3.scale(outward, beside),
      ),
      AutoMovieEngineVector3.scale(forward, near),
    );
  };
}

/* An arm's goal from its knuckles' place and its elbow's hint. */
type IGlove = (
  at: IAutoMovieVector3,
  elbow: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal;

/*
 * Prepare an arm goal that puts the fist's knuckles on a point with the elbow
 * bending toward a hint, the fist continuing the forearm: no wrist rotation
 * is imposed, and the wrist lies the fist socket's distance back along the
 * line from the hint to the point.
 * Parameter socket: The fist socket's place from the wrist.
 * Returns: The arm goal from where the knuckles go and where the elbow bends
 * toward, world metres.
 */
function prepareHumanGuardGlove(socket: IAutoMovieVector3): IGlove {
  const reach: number = AutoMovieEngineVector3.length(socket);
  return (
    at: IAutoMovieVector3,
    elbow: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal => {
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(at, elbow),
    );
    return {
      point: AutoMovieEngineVector3.subtract(
        at,
        AutoMovieEngineVector3.scale(along, reach),
      ),
      bend: elbow,
    };
  };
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
