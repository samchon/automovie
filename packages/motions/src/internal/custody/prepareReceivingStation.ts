import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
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

import { HUMAN_ARM_CLEARANCE_DIGITS } from "../arm-clearance/HUMAN_ARM_CLEARANCE_DIGITS";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import { halfBreadth } from "../hand-placement/human-hand/halfBreadth";

/**
 * Project the whole giving hand onto the handle. Rank both ends of the
 * receiver's legal slide by the space outside that interval. Overlapping
 * projections can still clear in 3D, so only material tests reject a grip.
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
  const owner: IAutoMovieMotionHumanPropReader.IHolder | undefined = reader.holderAt?.(
    at,
  );
  if (owner === undefined || owner.subject === context.subject)
    return undefined;
  const breadth: number | undefined = halfBreadth(context.body, side);
  if (breadth === undefined) return undefined;
  const other: IAutoMovieMotionHumanPerformerReader = context.performer(
    owner.subject,
  );
  const segments = other.body.colliders.segments.filter(({ bone }) =>
    bone === `${owner.side}LowerArm` || bone === `${owner.side}Hand` ||
    (bone.startsWith(owner.side) && HUMAN_ARM_CLEARANCE_DIGITS.test(bone)),
  );
  const bones: IAutoMovieResolvedBones = other.prepareBones(
    segments.map(({ bone }) => bone as AutoMovieHumanoidBone),
  )(at);
  const frame: IAutoMovieRigidTransform = reader.frame(at);
  const point: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(frame)(
    handle.frame.translation,
  );
  const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.multiply(frame.rotation, handle.frame.rotation),
    { x: 1, y: 0, z: 0 },
  );
  const back: IAutoMovieVector3 = AutoMovieCoreVector3.scale(axis, -1);
  const others: IAutoMovieCurlChainUntilContact.ICollider[] = [];
  let low: number = Infinity;
  let high: number = -Infinity;
  const placed = prepareHumanColliderPlacementPlace(segments)(bones);
  for (const { bone, shapes, pose } of placed)
    for (const shape of shapes) {
      others.push({
        shape,
        frame: pose,
        clearance: AutoMovieCoreFilmTolerance.RIGID,
      });
      // The forearm obstructs the approach but does not wrap the handle.
      if (bone === `${owner.side}LowerArm`) continue;
      const support = AutoMovieCorePhysics.preparePhysicalShapeSupport(shape);
      const along = (direction: IAutoMovieVector3): number => AutoMovieCoreVector3.dot(
        AutoMovieCoreVector3.subtract(support(pose, direction), point),
        axis,
      );
      low = Math.min(low, along(back));
      high = Math.max(high, along(axis));
    }
  const inset: number = Math.min(0.5, breadth / handle.length);
  return {
    along: inset === 0.5
      ? [inset]
      : high <= -low
        ? [1 - inset, inset]
        : [inset, 1 - inset],
    others,
  };
}

interface IStation {
  along: readonly [number, number?];
  others: readonly IAutoMovieCurlChainUntilContact.ICollider[];
}
