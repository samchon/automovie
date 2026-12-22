import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide as Side,
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ITravelPose } from "../human-travel/ITravelPose";

/** A stance where it meets the flight. */
type Meeting = Pick<ITravelPose, "root" | "limbs">;

interface IProps {
  readonly release: number;
  readonly touch: number;
  /** Film seconds of the first and the last shape that the legs take in the air. */
  readonly shaped?: { readonly first: number; readonly last: number };
  /** The push as it leaves the ground and the landing as it takes it. */
  readonly left?: Meeting;
  readonly taken?: Meeting;
  /** Metres that the feet lift at mid-flight above their path. */
  readonly rise: number;
  /** The bones of the flight's own posture, in the root's axes. */
  readonly posed: (time: number) => IAutoMovieResolvedBones;
}

/** A foot and the point its knee bends toward, in the root's axes. */
interface IPlace extends Frame {
  readonly bend: Vector;
}

/**
 * Lead the feet through the air from where a push leaves them to the shape of
 * the flight, and from there to where a landing takes them.
 *
 * A foot goes its way in the root's axes on the smoothstep of the keys beside
 * it. The place of a shape is its own forward kinematics, so goal and joints
 * agree there and the goal ends. A foot that the joints already lead between
 * two places has no goal at all.
 */
export function prepareAerialLegs({
  release, touch, shaped, left, taken, rise, posed,
}: IProps): (time: number, root: Frame) => ITravelPose["limbs"] {
  const pieces: ({ side: Side; from: number; to: number; a: IPlace; b: IPlace })[] = [];

  function shape(side: Side, time: number): IPlace | null {
    const bones = posed(time);
    const foot = bones[Index[`${side}Foot`]];
    const hip = bones[Index[`${side}UpperLeg`]];
    const knee = bones[Index[`${side}LowerLeg`]];
    if (!foot || !hip || !knee) return null;
    const { position, rotation } = Rigid.bone(foot);
    // A knee bends toward the front of its own thigh, however straight the leg is.
    const front: Vector = { x: 0, y: 0, z: V.distance(hip.worldPosition, knee.worldPosition) };
    return { position, rotation, bend: V.add(knee.worldPosition, Q.rotateVector(hip.worldRotation, front)) };
  }
  function place(side: Side, meeting: Meeting | undefined, time: number): { at: IPlace; led: boolean } | null {
    const own: IPlace | null = shape(side, time);
    const goal: Goal | undefined = meeting?.limbs[`${side}Leg`];
    if (!own || !meeting || !goal?.rotation) return own && { at: own, led: false };
    const local = Rigid.prepareRelative(meeting.root);
    const { position, rotation } = local({ position: goal.point, rotation: goal.rotation });
    return {
      at: { position, rotation, bend: local({ position: goal.bend, rotation: goal.rotation }).position },
      led: V.distance(position, own.position) > Tolerance.FILM_REFINEMENT ||
        Q.angle(rotation, own.rotation) > Tolerance.FILM_REFINEMENT_ANGLE * Q.DEG2RAD,
    };
  }

  if (left || taken) for (const side of ["left", "right"] as const) {
    const a = place(side, left, release), b = place(side, taken, touch);
    if (!a || !b) continue;
    if (!shaped) {
      if (a.led || b.led || rise > 0) pieces.push({ side, from: release, to: touch, a: a.at, b: b.at });
      continue;
    }
    const first = shape(side, shaped.first)!, last = shape(side, shaped.last)!;
    if (shaped.first > release && (a.led || rise > 0))
      pieces.push({ side, from: release, to: shaped.first, a: a.at, b: first });
    if (shaped.last > shaped.first && rise > 0)
      pieces.push({ side, from: shaped.first, to: shaped.last, a: first, b: last });
    if (touch > shaped.last && (b.led || rise > 0))
      pieces.push({ side, from: shaped.last, to: touch, a: last, b: b.at });
  }
  const paths = pieces.map(({ a, b, ...piece }) => ({ ...piece,
    position: V.prepareLerp(a.position, b.position), bend: V.prepareLerp(a.bend, b.bend),
    turn: Q.prepareSlerp(a.rotation, b.rotation) }));

  return (time, root) => {
    const limbs: ITravelPose["limbs"] = {};
    const world = Rigid.preparePoint(root);
    const flown: number = (time - release) / (touch - release);
    const up: number = rise * Unit.smoothstep(2 * Math.min(flown, 1 - flown));
    for (const { side, from, to, position, bend, turn } of paths) {
      if (time < from || time > to) continue;
      const share: number = Unit.smoothstep((time - from) / (to - from));
      const point: Vector = world(position(share));
      limbs[`${side}Leg`] = {
        point: { ...point, y: point.y + up }, bend: world(bend(share)),
        rotation: Q.multiply(root.rotation, turn(share)), reach: "along", planted: false,
      };
    }
    return limbs;
  };
}
