import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanStrikingRecord,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCollidersDistanceToSegment } from "../../internal/collider-distance/prepareHumanCollidersDistanceToSegment";
import { humanWeaponGirthArmRadii } from "../../internal/weapon-contact/humanWeaponGirthArmRadii";
import { humanWeaponGirthLegRadii } from "../../internal/weapon-contact/humanWeaponGirthLegRadii";

/*
 * A striking limb as the capture audits it, measured on the displayed bones and
 * the body's own measure: which hand or foot carries the strike (the one its
 * record declares), the limb as capsules, the capsules' signed gap to another
 * posed body, and the bare limb's length from its root joint.
 *
 * The capsules are the upper arm, the forearm and the fist, or the thigh, the
 * shank and the foot, each tapered between its joints' girths. Every gap is the
 * exact tapered-capsule distance of `humanCollidersDistanceToSegment`, so a
 * depth is the limb's own wherever along it the other body is met.
 */
export namespace StrikingLimb {
  /*
   * The end joint that carries a strike.
   */
  export type End = "leftHand" | "rightHand" | "leftFoot" | "rightFoot";

  /*
   * A body's posed bones, world frame.
   */
  export type Bones = IAutoMovieResolvedBones;

  /*
   * One capsule of a limb on shown bones: an axis swept by a radius, world
   * metres.
   */
  export interface ICapsule {
    /*
     * What part of the limb it is.
     */
    name: string;

    /*
     * One end of its axis.
     */
    a: IAutoMovieVector3;

    /*
     * The other end.
     */
    b: IAutoMovieVector3;

    /*
     * Its radius at `a`, metres.
     */
    radius: number;

    /*
     * Its radius at `b`, metres: the capsule tapers linearly between the two.
     */
    tail: number;
  }

  /*
   * A limb's signed gap to another body.
   */
  export interface IGap {
    /*
     * Metres between the surfaces, negative when the limb is inside.
     */
    distance: number;

    /*
     * The other body's nearest bone; undefined when there is no other body.
     */
    bone: AutoMovieHumanoidBone | undefined;

    /*
     * The limb's capsule that is nearest.
     */
    part: string;
  }

  /*
   * What a strike decided, read from the one weapon of its motion that records.
   * Parameter segment: The strike's segment.
   * Returns: The record, or undefined when the strike records nothing.
   */
  export function record(
    segment: Pick<IAutoMovieMotionHumanSegment, "motion">,
  ): IAutoMovieMotionHumanStrikingRecord.IRecord | undefined {
    return segment.motion.weapons
      .find(
        (weapon: IAutoMovieMotionHumanPreparedWeapon): boolean =>
          weapon.record !== undefined,
      )
      ?.record?.();
  }

  /*
   * The end joint carrying a strike: the limb the strike's record declares,
   * which every verdict then measures on the displayed bones, so a strike shown
   * with another limb than it declared fails its extension and its contact. The
   * other limbs move too (the guard follows the head, which stays on the
   * opponent while the trunk turns), so travel alone does not name the weapon.
   * A strike without a record is read from the display: the hand (a punch) or
   * the foot (a kick or a knee) that moves farthest from the segment's entry to
   * the instant the strike is audited at: its stop when it met something, its
   * peak otherwise. A strike stopped early has not moved its limb at the
   * planned contact it never reaches, so that instant is not the one read.
   *
   * A hand's travel is read in the frame of the highest chest bone the skeleton
   * has (the upper chest, or the chest), a foot's in the world: a rear-hand
   * punch turns the trunk by about 60 degrees, which carries the guarding lead
   * hand farther through the world than the punching fist travels, while only
   * the punching arm moves against the chest it hangs from. A kick's support
   * foot is planted in the world.
   * Parameter performance: The performance.
   * Parameter subject: The striker.
   * Parameter segment: The strike's segment.
   * Parameter until: The audited instant, film seconds.
   * Returns: The end joint.
   */
  export function end(
    performance: IAutoMovieMotionHumanPerformance.IView,
    subject: string,
    segment: IAutoMovieMotionHumanSegment,
    until: number,
  ): End {
    const declared: End | undefined = record(segment)?.limb;
    if (declared !== undefined) return declared;
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones(subject);
    const start: Bones = bonesOf(segment.entryTime);
    const mid: Bones = bonesOf(until);
    const punch: boolean = segment.name === "punch";
    const candidates: readonly End[] = punch
      ? ["leftHand", "rightHand"]
      : ["leftFoot", "rightFoot"];
    function seen(bones: Bones, bone: End): IAutoMovieVector3 {
      const world: IAutoMovieVector3 =
        bones[AutoMovieGeometryBoneIndex[bone]]!.worldPosition;
      if (!punch) return world;
      const chest: IAutoMovieResolvedBone = (bones[
        AutoMovieGeometryBoneIndex.upperChest
      ] ?? bones[AutoMovieGeometryBoneIndex.chest])!;
      return AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(chest.worldRotation),
        AutoMovieGeometryVector3.subtract(world, chest.worldPosition),
      );
    }
    let best: End = candidates[0]!;
    let far: number = -1;
    for (const bone of candidates) {
      const moved: number = AutoMovieGeometryVector3.length(
        AutoMovieGeometryVector3.subtract(seen(mid, bone), seen(start, bone)),
      );
      if (moved > far) {
        far = moved;
        best = bone;
      }
    }
    return best;
  }

  /*
   * The side of an end joint.
   * Parameter limb: The end joint.
   * Returns: Left or right.
   */
  export function side(limb: End): AutoMovieHumanSide {
    return limb === "leftHand" || limb === "leftFoot" ? "left" : "right";
  }

  /*
   * Whether an end joint is a foot.
   * Parameter limb: The end joint.
   * Returns: True for a leg.
   */
  export function leg(limb: End): boolean {
    return limb === "leftFoot" || limb === "rightFoot";
  }

  /*
   * The root joint a limb hangs from: the hip or the shoulder.
   * Parameter limb: The end joint.
   * Returns: The upper leg's or the upper arm's bone.
   */
  export function root(limb: End): AutoMovieHumanoidBone {
    const bones: ISideBones = BONES[side(limb)];
    return leg(limb) ? bones.upperLeg : bones.upperArm;
  }

  /*
   * A bare limb's length from its root joint, metres, an anatomical bound no
   * strike exceeds: the thigh, the shank and the foot for a kick, the thigh and
   * its radius for a knee, and the upper arm, the forearm and the hand for a
   * punch.
   * Parameter body: The body.
   * Parameter limb: The end joint.
   * Parameter knee: Whether the strike is a knee, which ends at the kneecap.
   * Returns: The length.
   */
  export function length(body: ILengthBody, limb: End, knee: boolean): number {
    const m: typeof body.measure = body.measure;
    if (knee) return m.thigh + m.thighRadius;
    return leg(limb)
      ? m.thigh + m.shank + m.footLength
      : m.upperArm + m.forearm + m.hand;
  }

  /*
   * A limb's capsules on shown bones, measured from the body.
   *
   * A leg is the thigh from the hip to the knee, the shank from the knee to the
   * ankle and the foot from the ankle to the ball; an arm is the upper arm from
   * the shoulder to the elbow, the forearm from the elbow to the wrist, and the
   * fist from the wrist to one forearm radius behind the knuckles, so the
   * fist's front is the knuckles. Each is tapered between the girths the
   * strikes' own weapons carry (`humanWeaponGirthLegRadii`,
   * `humanWeaponGirthArmRadii`).
   * Parameter body: The limb's body.
   * Parameter limb: The end joint.
   * Returns: The reader of the capsules, from the root outward, from the limb's
   * posed bones.
   */
  export function prepareCapsules(
    body: IAutoMovieMotionHumanBody,
    limb: End,
  ): (bones: Bones) => ICapsule[] {
    const s: AutoMovieHumanSide = side(limb);
    if (leg(limb)) {
      const [thigh, shank, sole]: [
        readonly [number, number],
        readonly [number, number],
        readonly [number, number],
      ] = humanWeaponGirthLegRadii(body);
      const ball: ReturnType<
        typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
      > =
        AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          body.surfaces.sockets[s === "left" ? "ballLeft" : "ballRight"],
        );
      const hip: number = AutoMovieGeometryBoneIndex[BONES[s].upperLeg];
      const kneeAt: number = AutoMovieGeometryBoneIndex[BONES[s].lowerLeg];
      const ankle: number = AutoMovieGeometryBoneIndex[BONES[s].foot];
      return (bones: Bones): ICapsule[] => {
        const foot: IAutoMovieResolvedBone = bones[ankle]!;
        const knee: IAutoMovieVector3 = bones[kneeAt]!.worldPosition;
        return [
          {
            name: "thigh",
            a: bones[hip]!.worldPosition,
            b: knee,
            radius: thigh[0],
            tail: thigh[1],
          },
          {
            name: "shank",
            a: knee,
            b: foot.worldPosition,
            radius: shank[0],
            tail: shank[1],
          },
          {
            name: "foot",
            a: foot.worldPosition,
            b: ball(foot).point,
            radius: sole[0],
            tail: sole[1],
          },
        ];
      };
    }
    const fist: ReturnType<
      typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
    > = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      body.surfaces.sockets[s === "left" ? "fistLeft" : "fistRight"],
    );
    const [upper, [r]]: [
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
    ] = humanWeaponGirthArmRadii(body);
    const shoulder: number = AutoMovieGeometryBoneIndex[BONES[s].upperArm];
    const elbowAt: number = AutoMovieGeometryBoneIndex[BONES[s].lowerArm];
    const wrist: number = AutoMovieGeometryBoneIndex[BONES[s].hand];
    return (bones: Bones): ICapsule[] => {
      const hand: IAutoMovieResolvedBone = bones[wrist]!;
      const elbow: IAutoMovieVector3 = bones[elbowAt]!.worldPosition;
      const reach: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        fist(hand).point,
        hand.worldPosition,
      );
      const span: number = AutoMovieGeometryVector3.length(reach);
      return [
        {
          name: "upper arm",
          a: bones[shoulder]!.worldPosition,
          b: elbow,
          radius: upper[0],
          tail: upper[1],
        },
        {
          name: "forearm",
          a: elbow,
          b: hand.worldPosition,
          radius: r,
          tail: r,
        },
        {
          name: "fist",
          a: hand.worldPosition,
          b: AutoMovieGeometryVector3.add(
            hand.worldPosition,
            AutoMovieGeometryVector3.scale(
              reach,
              Math.max(0, span - r) / Math.max(1e-9, span),
            ),
          ),
          radius: r,
          tail: r,
        },
      ];
    };
  }

  /*
   * The signed distance from a point to a tapered capsule's surface, metres:
   * the least over the axis of the distance to the axis point less the radius
   * there. With `s` the point's coordinate along the axis from `a`, `h` its
   * distance from the axis line and `k` the radius's change per metre, the
   * derivative of `sqrt((s - u)^2 + h^2) - r(u)` vanishes at `u = s + k h /
   * sqrt(1 - k^2)`; the function is convex, so that point clamped to the axis
   * is the least. A capsule whose radius changes by its length or more is one
   * end's sphere around the other, read at both ends.
   * Parameter point: The point, world metres.
   * Parameter capsule: The capsule.
   * Returns: Metres, negative inside.
   */
  export function surface(point: IAutoMovieVector3, capsule: ICapsule): number {
    const axis: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      capsule.b,
      capsule.a,
    );
    const length: number = AutoMovieGeometryVector3.length(axis);
    function at(u: number): number {
      return (
        AutoMovieGeometryVector3.length(
          AutoMovieGeometryVector3.subtract(
            point,
            length > 1e-12
              ? AutoMovieGeometryVector3.add(
                  capsule.a,
                  AutoMovieGeometryVector3.scale(axis, u / length),
                )
              : capsule.a,
          ),
        ) -
        (capsule.radius +
          (length > 1e-12 ? ((capsule.tail - capsule.radius) * u) / length : 0))
      );
    }
    if (length <= 1e-12) return at(0);
    const k: number = (capsule.tail - capsule.radius) / length;
    if (Math.abs(k) >= 1) return Math.min(at(0), at(length));
    const from: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      point,
      capsule.a,
    );
    const s: number = AutoMovieGeometryVector3.dot(from, axis) / length;
    const h: number = Math.sqrt(
      Math.max(0, AutoMovieGeometryVector3.dot(from, from) - s * s),
    );
    return at(
      Math.min(length, Math.max(0, s + (k * h) / Math.sqrt(1 - k * k))),
    );
  }

  /*
   * A limb's signed gap to another posed body: the least over the limb's
   * capsules of the exact distance from the tapered capsule to the other body's
   * colliders.
   * Parameter body: The limb's body.
   * Parameter limb: The end joint.
   * Parameter other: The other body.
   * Returns: The reader of the gap, the other body's nearest bone and the
   * limb's nearest capsule, from the limb's posed bones and the other body's.
   */
  export function prepareGap(
    body: IAutoMovieMotionHumanBody,
    limb: End,
    other: IAutoMovieMotionHumanBody,
  ): (bones: Bones, others: Bones) => IGap {
    const capsules: ReturnType<typeof prepareCapsules> = prepareCapsules(
      body,
      limb,
    );
    // The taper of each capsule is the limb's own, so its distance reader is
    // prepared once for the pair of bodies, by the capsule's place in the limb.
    const arm: readonly [
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
    ] = humanWeaponGirthArmRadii(body);
    const tapers: readonly (readonly [number, number])[] = leg(limb)
      ? humanWeaponGirthLegRadii(body)
      : [arm[0], [arm[1][0], arm[1][0]], [arm[1][0], arm[1][0]]];
    const distances: readonly ReturnType<
      typeof prepareHumanCollidersDistanceToSegment
    >[] = tapers.map((taper) =>
      prepareHumanCollidersDistanceToSegment(other, taper),
    );
    return (bones: Bones, others: Bones): IGap => {
      let best: IGap = { distance: Infinity, bone: undefined, part: "nothing" };
      const posed: ICapsule[] = capsules(bones);
      for (let i: number = 0; i < posed.length; i++) {
        const c: ICapsule = posed[i]!;
        const near: IAutoMovieMotionHumanColliders.IDistance = distances[i]!(
          others,
        )(c.a, c.b);
        if (near.distance < best.distance)
          best = {
            distance: near.distance,
            bone: near.bone,
            part: c.name,
          };
      }
      return best;
    };
  }

  /** The `body` argument of `length`. */
  export interface ILengthBody {
    measure: Pick<
      IAutoMovieMotionHumanBody["measure"],
      | "upperArm"
      | "forearm"
      | "hand"
      | "thigh"
      | "shank"
      | "footLength"
      | "thighRadius"
    >;
  }
}

/*
 * The bones of one side's limbs.
 */
interface ISideBones {
  upperLeg: AutoMovieHumanoidBone;
  lowerLeg: AutoMovieHumanoidBone;
  foot: AutoMovieHumanoidBone;
  upperArm: AutoMovieHumanoidBone;
  lowerArm: AutoMovieHumanoidBone;
  hand: AutoMovieHumanoidBone;
}

/*
 * The limb bones by side.
 */
const BONES: Readonly<Record<AutoMovieHumanSide, ISideBones>> = {
  left: {
    upperLeg: "leftUpperLeg",
    lowerLeg: "leftLowerLeg",
    foot: "leftFoot",
    upperArm: "leftUpperArm",
    lowerArm: "leftLowerArm",
    hand: "leftHand",
  },
  right: {
    upperLeg: "rightUpperLeg",
    lowerLeg: "rightLowerLeg",
    foot: "rightFoot",
    upperArm: "rightUpperArm",
    lowerArm: "rightLowerArm",
    hand: "rightHand",
  },
};
