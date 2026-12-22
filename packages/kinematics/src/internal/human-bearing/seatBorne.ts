import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { floorAttitude } from "../floor-descent/floorAttitude";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { bodySurface } from "./bodySurface";
import { gripRegion } from "./gripRegion";
import type { IBorneSeat } from "./IBorneSeat";
import type { IPosedBody } from "./IPosedBody";
import { posedArm } from "./posedArm";

const UP: Vector = { x: 0, y: 1, z: 0 };
const ACROSS: Vector = { x: 1, y: 0, z: 0 };

/**
 * Place a borne body on its bearers by their keys.
 *
 * A body rests with its region on the region of the bearer, or above it by the
 * lift that the key gives in arm lengths. A hand seat has no such region: the
 * regions over the hands lie midway between the bearers, as low as their arms
 * hang when they reach there. Between two bearers the body takes the middle of
 * both keys. A body that drags tips about its resting region until its heels
 * meet the floor, or hangs straight where they do not reach it.
 *
 * @param bones The borne body in the posture of the key, before it is placed.
 * @returns The place, or the reason why there is none.
 */
export function seatBorne(rig: IRig, bones: IAutoMovieResolvedBones, seats: readonly IBorneSeat[]): IBorneSeat.IPlace | string {
  const hips: Vector | undefined = bones[Index.hips]?.worldPosition;
  if (!hips) return "The borne body has no pelvis.";
  const points: Vector[] = [];
  const frames: Frame[] = [];
  let heels: Vector | null = null;
  for (const { key, bearer } of seats) {
    let rotation = floorAttitude(bearer.root.rotation, key.turn, key.pitch, 0);
    let point: Vector;
    let socket: Vector;
    if (key.rests !== undefined && key.on !== undefined) {
      const on: Frame | null = bodySurface(bearer, key.on);
      const rests: Frame | undefined = rigSite(rig, bones, key.rests);
      if (!on || !rests) return `The region ${key.rests} or ${key.on} is not measured.`;
      const arm = key.rise === undefined ? null : posedArm(bearer, "left") ?? posedArm(bearer, "right");
      if (arm === null && key.rise !== undefined) return "The lift has no measured arm.";
      point = arm ? V.addScaled(on.position, UP, key.rise! * arm.length) : on.position;
      socket = rests.position;
    } else {
      const seat = handSeat(rig, bones, seats);
      if (typeof seat === "string") return seat;
      ({ point, socket } = seat);
    }
    if (key.ground) {
      const heel: Vector | null = middle(["heelLeft", "heelRight"].map((name) => rigSite(rig, bones, name)?.position));
      if (!heel) return "The body drags on heels that are not measured.";
      const arm: Vector = Q.rotateVector(rotation, V.subtract(heel, socket));
      const axis: Vector = Q.rotateVector(rotation, ACROSS);
      const side: number = V.cross(axis, arm).y;
      const length: number = Math.hypot(arm.y, side);
      const height: number = point.y - bearer.root.position.y;
      const phase: number = Math.atan2(side, arm.y);
      const swing: number = Math.acos(Math.max(-1, Math.min(1, length > 0 ? -height / length : -1)));
      const [near, far] = [phase + swing, phase - swing].map((angle) => Math.atan2(Math.sin(angle), Math.cos(angle)));
      const tip: number = Math.abs(near!) <= Math.abs(far!) ? near! : far!;
      rotation = Q.multiply(Q.prepareAxisAngle(axis)(tip / Q.DEG2RAD), rotation);
      heels = V.add(point, Q.rotateVector(rotation, V.subtract(heel, socket)));
    }
    // Locked hands hang from the arms, so each bearer lifts below its own shoulders.
    points.push(key.rests !== undefined ? point : shoulders([bearer]) ?? point);
    frames.push({ rotation, position: V.subtract(point, Q.rotateVector(rotation, socket)) });
  }
  const [first, second] = frames;
  if (!first) return "The body has no bearer.";
  if (!second) return { root: first, points, heels };
  const rotation = Q.prepareSlerp(first.rotation, second.rotation)(0.5);
  const pelvis: Vector = V.scale(V.add(Rigid.preparePoint(first)(hips), Rigid.preparePoint(second)(hips)), 0.5);
  return { root: { rotation, position: V.subtract(pelvis, Q.rotateVector(rotation, hips)) }, points, heels };
}

/** The place over the locked hands and the point of the borne body that lies there. */
function handSeat(
  rig: IRig, bones: IAutoMovieResolvedBones, seats: readonly IBorneSeat[],
): { point: Vector; socket: Vector } | string {
  const regions: ReadonlySet<string> = new Set(seats.flatMap(({ key }) =>
    key.holds.flatMap((hold) => hold ? gripRegion(hold.grips) ?? [] : [])));
  if (!regions.size || seats.length < 2)
    return "A body without a resting region sits over the locked hands of two bearers.";
  const socket: Vector | null = middle([...regions].map((region) => rigSite(rig, bones, region)?.position));
  const arms = seats.flatMap(({ bearer }) => (["left", "right"] as const).map((side) => posedArm(bearer, side)));
  const centre: Vector | null = shoulders(seats.map(({ bearer }) => bearer));
  if (!socket || !centre) return "The hand seat has no measured regions or arms.";
  // Every arm reaches the middle, so the shortest drop is the height that all share.
  const height: number = Math.max(...arms.map((arm) => {
    const { shoulder, length } = arm!;
    return shoulder.y - Math.sqrt(Math.max(0, length ** 2 - (shoulder.x - centre.x) ** 2 - (shoulder.z - centre.z) ** 2));
  }));
  return { point: { ...centre, y: height }, socket };
}

/** The middle of all shoulders. */
function shoulders(bodies: readonly IPosedBody[]): Vector | null {
  return middle(bodies.flatMap((body) => (["left", "right"] as const).map((side) => posedArm(body, side)?.shoulder)));
}

/** The mean of the places,null when one of them is missing. */
function middle(places: readonly (Vector | undefined)[]): Vector | null {
  let sum: Vector = { x: 0, y: 0, z: 0 };
  for (const place of places) {
    if (!place) return null;
    sum = V.add(sum, place);
  }
  return places.length ? V.scale(sum, 1 / places.length) : null;
}
