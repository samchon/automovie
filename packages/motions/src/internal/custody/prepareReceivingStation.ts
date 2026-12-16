import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import { halfBreadth } from "../hand-placement/human-hand/halfBreadth";
import { HUMAN_ARM_CLEARANCE_DIGITS } from "../arm-clearance/HUMAN_ARM_CLEARANCE_DIGITS";

/**
 * The giving hand is fixed by the offer. Project its thumb onto the handle
 * and take the far end of the legal slide, reserving the receiver's half
 * breadth at both ends. The interval is only a candidate. Closure still
 * has to reach the solid while clearing the other palm, digits and forearm.
 */
export function prepareReceivingStation(
  context: IAutoMovieMotionHumanActionContext,
  reader: IAutoMovieMotionHumanPropReader,
  site: string,
  side: AutoMovieHumanSide,
  time: number,
): IStation | undefined {
  const handle: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
    (candidate: IAutoMovieAffordance): boolean => candidate.id === site,
  );
  if (handle?.symmetry !== "round" || handle.grip !== "power" ||
      handle.length === undefined || !(handle.length > 0) || !context.settled)
    return undefined;
  const at: number = context.offset + time;
  const owner: IAutoMovieMotionHumanPropReader.IHolder | undefined = reader.holderAt?.(at);
  if (owner === undefined || owner.subject === context.subject) return undefined;
  const breadth: number | undefined = halfBreadth(context.body, side);
  if (breadth === undefined) return undefined;
  const other: IAutoMovieMotionHumanPerformerReader = context.performer(owner.subject);
  const segments = other.body.colliders.segments.filter(({ bone }) =>
    bone === `${owner.side}LowerArm` || bone === `${owner.side}Hand` ||
    (bone.startsWith(owner.side) && HUMAN_ARM_CLEARANCE_DIGITS.test(bone)),
  );
  const thumb: AutoMovieHumanoidBone = `${owner.side}ThumbDistal`;
  const bones: IAutoMovieResolvedBones = other.prepareBones([
    thumb, ...segments.map(({ bone }) => bone as AutoMovieHumanoidBone),
  ])(at);
  const frame: IAutoMovieRigidTransform = reader.frame(at);
  const point: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(frame)(
    handle.frame.translation,
  );
  const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.multiply(frame.rotation, handle.frame.rotation),
    { x: 1, y: 0, z: 0 },
  );
  const projection: number = AutoMovieCoreVector3.dot(
    AutoMovieCoreVector3.subtract(bones[AutoMovieCoreBoneIndex[thumb]]!.worldPosition, point),
    axis,
  );
  const inset: number = Math.min(0.5, breadth / handle.length);
  return {
    along: projection <= 0 ? 1 - inset : inset,
    others: prepareHumanColliderPlacementPlace(segments)(bones).flatMap(
      ({ shapes, pose }) => shapes.map((shape) => ({
        shape, frame: pose, clearance: AutoMovieCoreFilmTolerance.RIGID,
      })),
    ),
  };
}

interface IStation {
  along: number;
  others: readonly IAutoMovieCurlChainUntilContact.ICollider[];
}
