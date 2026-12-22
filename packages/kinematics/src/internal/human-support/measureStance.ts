import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStanceFoot } from "../human-gait/IStanceFoot";
import { placeLevel } from "../human-gait/placeLevel";
import { soleHeading } from "../human-gait/soleHeading";
import type { IRig } from "../performance/retainedRigs";
import type { IStanceMeasure } from "./IStanceMeasure";
import type { ISupportInput } from "./ISupportInput";
import { supportSocket } from "./supportSocket";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** One leg's measurements. */
interface ILeg {
  foot: IStanceFoot;
  sole: IAutoMovieRigidTransform;
  thigh: number;
  shin: number;

  /** The sole and the hip joint in the rest, and the sole on entry. */
  rest: IAutoMovieRigidTransform;
  hip: IAutoMovieVector3;
  entered: IAutoMovieRigidTransform;
}

/**
 * Measure a body and the stance that it enters an action with.
 *
 * @returns `undefined` where the rig lacks a leg, a point of the sole or the
 *   foot's breadth.
 */
export function measureStance(input: Pick<ISupportInput, "rig" | "bones" | "root">): IStanceMeasure | undefined {
  const { rig, bones, root } = input;
  if (!rig.resolve || !rig.skeleton) return undefined;
  const rest: IAutoMovieResolvedBones = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [] });
  const heading: number = soleHeading(root);
  const left: ILeg | undefined = measureLeg(rig, rest, bones, root, "left");
  const right: ILeg | undefined = measureLeg(rig, rest, bones, root, "right");
  const pelvis: IAutoMovieResolvedBone | null | undefined = rest[Index.hips];
  if (!left || !right || !pelvis) return undefined;
  const middle: IAutoMovieVector3 = V.scale(V.add(left.rest.position, right.rest.position), 0.5);
  return {
    body: {
      hipHeight: (left.hip.y + right.hip.y) / 2 - middle.y,
      // The centre of mass of a standing body lies in the pelvis.
      centreHeight: pelvis.worldPosition.y - middle.y,
      soleLength: left.foot.toe.z - left.foot.heel.z,
      soleBreadth: left.foot.breadth,
      spacing: V.distance(left.rest.position, right.rest.position),
      toeOut: (soleHeading(left.rest) - soleHeading(right.rest)) / 2,
      root: V.scale(middle, -1),
    },
    entry: { root: { position: root.position, heading }, feet: { left: left.entered, right: right.entered } },
    feet: { left: left.foot, right: right.foot },
    legs: { left: { thigh: left.thigh, shin: left.shin }, right: { thigh: right.thigh, shin: right.shin } },
    soles: { left: left.sole, right: right.sole },
  };
}

function measureLeg(
  rig: IRig, rest: IAutoMovieResolvedBones, bones: IAutoMovieResolvedBones, root: IAutoMovieRigidTransform,
  side: AutoMovieHumanSide,
): ILeg | undefined {
  const suffix: string = side === "left" ? "Left" : "Right";
  const upper: IAutoMovieResolvedBone | null | undefined = bones[Index[`${side}UpperLeg`]];
  const lower: IAutoMovieResolvedBone | null | undefined = bones[Index[`${side}LowerLeg`]];
  const foot: IAutoMovieResolvedBone | null | undefined = bones[Index[`${side}Foot`]];
  const standing: IAutoMovieResolvedBone | null | undefined = rest[Index[`${side}Foot`]];
  const hip: IAutoMovieResolvedBone | null | undefined = rest[Index[`${side}UpperLeg`]];
  const socket: IAutoMovieRigidTransform | undefined = supportSocket(rig, rest, `${side}Foot`, "sole" + suffix);
  const breadth: number | undefined = rig.measures?.get("footBreadth");
  if (!upper || !lower || !foot || !standing || !hip || !socket || breadth === undefined) return undefined;
  // The site's +Y points out of the body, the sole's out of the floor.
  const sole: IAutoMovieRigidTransform = {
    position: socket.position, rotation: Q.multiply(socket.rotation, { x: 0, y: 0, z: -1, w: 0 }) };
  const toSole: (point: IAutoMovieVector3) => IAutoMovieVector3 = Rigid.prepareLocalPoint(sole);
  function find(name: string): IAutoMovieVector3 | undefined {
    const site: IAutoMovieRigidTransform | undefined = supportSocket(rig, rest, `${side}Foot`, name + suffix);
    return site && toSole(site.position);
  }
  const heel: IAutoMovieVector3 | undefined = find("heel");
  const ball: IAutoMovieVector3 | undefined = find("ball");
  const toe: IAutoMovieVector3 | undefined = find("toe");
  if (!heel || !ball || !toe) return undefined;
  return {
    sole, hip: hip.worldPosition,
    foot: {
      heel, ball, toe, breadth, ankle: Rigid.prepareRelative(sole)({ position: ORIGIN, rotation: Q.identity() }),
      hip: placeLevel(ORIGIN, -soleHeading(root), Q.rotateVector(root.rotation, upper.worldPosition)).position,
    },
    thigh: V.distance(upper.worldPosition, lower.worldPosition),
    shin: V.distance(lower.worldPosition, foot.worldPosition),
    rest: Rigid.prepareCompose(Rigid.bone(standing))(sole),
    entered: Rigid.prepareCompose(Rigid.prepareCompose(root)(Rigid.bone(foot)))(sole),
  };
}
