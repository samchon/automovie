import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../../posture/internal/HumanHand";
import type { IHumanPoseBones } from "../../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareRefitHumanPosture } from "../../../posture/internal/prepareRefitHumanPosture";
import { prepareResolveHumanPosture } from "../../../posture/internal/prepareResolveHumanPosture";
import { HumanMountRider } from "../../../lexicon/internal/HumanMountRider";
import type { HumanRideHands } from "../../../lexicon/internal/HumanRideHands";
import { preparePlaceRideReinPalm } from "../../../lexicon/internal/preparePlaceRideReinPalm";

/*
 * Fit one grip per hand for a complete staged floor-aid trajectory.
 */
export namespace humanAidWalkGrip {
  /*
   * One sampled instant of the aided walk: the aid's displayed floor frame and
   * the body's planned posture.
   */
  export interface IStation {
    /*
     * The aid's world frame, metres.
     */
    frame: IAutoMovieRigidTransform;

    /*
     * The walker's posture at that instant.
     */
    body: IAutoMovieMotionHumanPosture;
  }

  /*
   * Named hand contact and its prepared digit closure.
   */
  export interface IHand {
    /*
     * Holding side.
     */
    side: AutoMovieHumanSide;

    /*
     * Model-space grip.
     */
    affordance: IAutoMovieAffordance;

    /*
     * Distance along the actual grip rod from its centre.
     */
    offset: number;

    /*
     * Hand approach about the grip axis, in degrees.
     */
    angle: number;

    /*
     * The crutch user's wrist-relative palm used to seat it on the rod.
     */
    palm?: IAutoMovieMotionHumanHand.IFrame;

    /*
     * Fitted closure over the actual grip collider.
     */
    digits: IAutoMovieMotionHumanPosture["joints"];
  }

  /*
   * Prepare the conversion of a model grip into the world grip role the native
   * holding solver expects, for a grip offset and approach.
   */
  export function prepareTarget(
    contact: IAutoMovieAffordance,
    offset: number,
    angle: number,
    palm?: IAutoMovieMotionHumanHand.IFrame,
  ): (world: IAutoMovieRigidTransform) => HumanRideHands.IMaterialGrip {
    const approach: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(angle);
    const radius: number = (contact.aperture ?? 0) / 2;
    const along: IAutoMovieVector3 = { x: 0, y: 0, z: offset };
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const rod: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const placement = palm === undefined
      ? undefined
      : preparePlaceRideReinPalm(palm);
    return (world: IAutoMovieRigidTransform): HumanRideHands.IMaterialGrip => {
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        world.rotation,
        contact.frame.rotation,
      );
      return {
        point: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            world.position,
            AutoMovieEngineQuaternion.rotateVector(
              world.rotation,
              contact.frame.translation,
            ),
          ),
          AutoMovieEngineQuaternion.rotateVector(rotation, along),
        ),
        normal: AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.multiply(rotation, approach),
          up,
        ),
        axis: AutoMovieEngineQuaternion.rotateVector(rotation, rod),
        radius,

        // The existing surface-aligned hand fit reads this wrist-relative frame.
        ...(placement === undefined ? {} : { reinPalm: placement }),
      };
    };
  }

  /*
   * Observe the palm for one synchronous candidate search. A leg with a world
   * goal is fitted before the arms in the ordinary solve, so every candidate
   * can start from that exact placed stance when no other limb couples it.
   */
  export function preparePalm(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    arm: IAutoMovieHumanLimbGoal,
  ) => IAutoMovieResolvedBone {
    const hand: "leftHand" | "rightHand" =
      side === "left" ? "leftHand" : "rightHand";
    const place: IHumanPoseBones = preparePoseBones(body, [hand]);
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const refit: ReturnType<typeof prepareRefitHumanPosture> =
      prepareRefitHumanPosture(body);
    const goalOf = (
      arm: IAutoMovieHumanLimbGoal,
    ): IAutoMovieMotionHumanPosture["limbs"] =>
      side === "left" ? { leftArm: arm } : { rightArm: arm };
    return (
      posture: IAutoMovieMotionHumanPosture,
      arm: IAutoMovieHumanLimbGoal,
    ): IAutoMovieResolvedBone => {
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = posture.limbs;
      let pose: IAutoMoviePose;
      if (
        posture.rotation === undefined &&
        posture.digits === undefined &&
        limbs.leftArm === undefined &&
        limbs.rightArm === undefined &&
        limbs.leftLeg?.on === undefined &&
        limbs.rightLeg?.on === undefined
      ) {
        const stance: IAutoMoviePose = resolve(posture).pose;
        pose = refit(stance, goalOf(arm), {}).pose;
      } else
        pose = resolve({
          ...posture,
          limbs: { ...limbs, ...goalOf(arm) },
        }).pose;
      return place(pose)[AutoMovieEngineBoneIndex[hand]]!;
    };
  }

  /*
   * Select a sustainable approach and close the fingers over the model solid.
   */
  export function fit(
    body: IAutoMovieMotionHumanBody,
    entry: IAutoMovieMotionHumanPosture,
    subject: string,
    shapes: readonly IAutoMoviePhysicalShape[],
    affordances: readonly IAutoMovieAffordance[],
    start: IAutoMovieRigidTransform,
    kind: IAutoMovieMotionHumanAidWalk["kind"],
    sides: readonly AutoMovieHumanSide[],
    stations: readonly IStation[],
    refuse: (axis: string, value: unknown, reason: string) => never,
  ): readonly IHand[] {
    const walker: boolean = kind === "walker";
    return sides.map((side: AutoMovieHumanSide): IHand => {
      const id: string = walker ? `${side}Grip` : "grip";
      const affordance: IAutoMovieAffordance | undefined = affordances.find(
        (value: IAutoMovieAffordance): boolean =>
          value.id === id && value.kind === "handle",
      );
      if (affordance === undefined)
        return refuse("prop", subject, `the placed aid does not declare ${id}`);
      const length: number = affordance.length ?? 0;
      // A walker rail and a cane handle are rods the hand can take anywhere
      // along and at any roll about, so both search stations and approaches.
      // A cane that turns with its walker's stations needs that roll: its
      // straight-on approach leaves one turned station 13 mm off the rod.
      // A forearm crutch's grip is seated by the measured palm frame alone.
      const searched: boolean = kind !== "crutch";
      const offsets: readonly number[] = searched
        ? [0, -1, 1, -2, 2, -3, 3].map((step): number => (step * length) / 8)
        : [0];
      const angles: readonly number[] = searched
        ? [0, -15, 15, -30, 30, -45, 45, -60, 60, -75, 75, -90, 90]
        : [0];
      const palm: IAutoMovieHumanoidSurfaces.IFrame =
        body.surfaces.regions[side === "left" ? "palmLeft" : "palmRight"];
      const measured: IAutoMovieMotionHumanHand.IFrame | undefined =
        kind === "crutch"
          ? HumanHand.prepareOffset(body, side, "palm")()
          : undefined;
      const center: IAutoMovieVector3 = prepareTarget(affordance, 0, 0)(start).point;
      const solid: IAutoMoviePhysicalShape | undefined = shapes.reduce<
        IAutoMoviePhysicalShape | undefined
      >(
        (best, shape): IAutoMoviePhysicalShape =>
          best === undefined ||
          AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(start)(center, center) <
            AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(best)(start)(center, center)
            ? shape
            : best,
        undefined,
      );
      if (solid === undefined)
        return refuse(id, subject, "the grip has no physical rod");
      const placePalm: ReturnType<typeof preparePalm> = preparePalm(body, side);
      const hold: ReturnType<typeof HumanMountRider.prepareHold> =
        HumanMountRider.prepareHold(body, side);
      const palmPoint: ReturnType<
        typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
      > =
        AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
          palm,
        );
      const prepareDistance: ShapeDistance =
        AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(solid);
      const walk: readonly IWalk[] = stations.map(
        (station: IStation): IWalk => ({
          station,
          distance: prepareDistance(station.frame),
        }),
      );
      // Keep the admitted approach whose worst station misses least, not the
      // first admitted: an approach that only just stays within `GRIP_GAP`
      // shows the palm off the rod wherever the walk is hardest. Until one is
      // admitted a candidate stops at `GRIP_GAP`, so a refusal still reports
      // the least of the partial misses; after, it stops at the best so far.
      let best: IChoice | undefined;
      let miss: number = Infinity;
      for (const offset of offsets)
        for (const angle of angles) {
          const limit: number = best?.worst ?? GRIP_GAP;
          let worst: number = 0;
          const grip: ReturnType<typeof prepareTarget> = prepareTarget(
            affordance,
            offset,
            angle,
            measured,
          );
          for (const { station, distance } of walk) {
            const selected: IAutoMovieMotionHumanMountRider.IHoldGrip = grip(
              station.frame,
            );
            const { arm }: IAutoMovieMotionHumanMountRider.IHoldResult =
              hold(station.body, selected, 1, {});
            const wrist: IAutoMovieResolvedBone = placePalm(station.body, arm);
            const contact: IAutoMovieVector3 = palmPoint(wrist);
            worst = Math.max(worst, Math.abs(distance(contact, contact)));
            if (worst > limit) break;
          }
          if (worst > limit) miss = Math.min(miss, worst);
          else if (best === undefined || worst < best.worst)
            best = { offset, angle, worst };
        }
      if (best === undefined)
        return refuse(
          id,
          miss,
          `the modeled grips miss by at least ${(miss * 1000).toFixed(1)} mm`,
        );
      return {
        side,
        affordance,
        offset: best.offset,
        angle: best.angle,
        ...(measured === undefined ? {} : { palm: measured }),
        digits: HumanMountRider.prepareClosed(
          body,
          side,
          shapes,
        )(
          entry,
          prepareTarget(affordance, best.offset, best.angle, measured)(start),
          start,
        ),
      };
    });
  }
}

type ShapeDistance = ReturnType<
  typeof AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance
>;

/*
 * One station of the walk and the distance of its frame to the grip rod.
 */
interface IWalk {
  station: humanAidWalkGrip.IStation;
  distance: ReturnType<ShapeDistance>;
}

/*
 * One admitted grip approach and the largest palm-to-rod miss over its walk.
 */
interface IChoice {
  /*
   * Distance along the grip rod from its centre, metres.
   */
  offset: number;

  /*
   * Hand approach about the grip axis, degrees.
   */
  angle: number;

  /*
   * Largest palm-to-rod distance over the sampled stations, metres.
   */
  worst: number;
}

/*
 * Palm-to-rod stage admission in world metres.
 */
const GRIP_GAP: number = 0.01;
