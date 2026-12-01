import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveHumanTrunk } from "./resolveHumanTrunk";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanColliderBones } from "../../posture/internal/humanColliderBones";
import { prepareHumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";

/*
 * Where each hand of a bearer holds, in that bearer's anchor frame: the borne
 * region it holds on the coupling's key pose, left then right; null for a hand
 * that does not hold.
 * Parameter borne: The borne body.
 * Parameter coupling: The coupling.
 * Parameter row: The carry's row.
 * Returns: At the bearer whose hands and anchor are read and the carry posture
 * builder, called only for a bearer with a hold, the two holds, each the held
 * region's point and outward normal in that bearer's anchor frame, and the
 * anchor bone.
 */
export function prepareCarriedHoldGeometry(
  borne: IAutoMovieMotionHumanBody,
  coupling: IAutoMovieMotionCoupling,
  row: IAutoMovieMotionHumanCarried.IRow,
): (
  role: string,
  key: CarriedKey,
) => IAutoMovieMotionHumanCarriedCouplingPose.IHoldsResult {
  const placement: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(borne);
  return (
    role: string,
    key: CarriedKey,
  ): IAutoMovieMotionHumanCarriedCouplingPose.IHoldsResult =>
    held(borne, coupling, row, placement, role, key);
}

/*
 * The carry posture builder.
 */
type CarriedKey = (
  row: IAutoMovieMotionHumanCarried.IRow,
  legs: readonly [number, number, number],
) => IAutoMovieMotionHumanPosture;

/*
 * One bearer's two holds.
 */
function held(
  borne: IAutoMovieMotionHumanBody,
  coupling: IAutoMovieMotionCoupling,
  row: IAutoMovieMotionHumanCarried.IRow,
  placement: ReturnType<typeof prepareHumanColliderPlacement>,
  role: string,
  key: CarriedKey,
): IAutoMovieMotionHumanCarriedCouplingPose.IHoldsResult {
  // A further bearer reads the places in its own anchor frame.
  const frame: IAutoMovieMotionCoupling.IBearerFrame | undefined =
    role === coupling.bearer ? undefined : coupling.bearers?.[role];
  const borneBy: IAutoMovieMotionCoupling.IContact[] = coupling.contacts.filter(
    (c: IAutoMovieMotionCoupling.IContact): boolean =>
      c.kind === "bear" && c.on.role === role,
  );
  const left: MaybeContact = borneBy.find(
    (c: IAutoMovieMotionCoupling.IContact): boolean =>
      c.on.region === "palmLeft",
  );
  const right: MaybeContact = borneBy.find(
    (c: IAutoMovieMotionCoupling.IContact): boolean =>
      c.on.region === "palmRight",
  );
  const anchor: AutoMovieHumanoidBone = frame?.anchor ?? coupling.anchor;
  if (left === undefined && right === undefined)
    return { anchor, places: [null, null] };

  const keyed: IAutoMovieMotionHumanPosture = key(row, coupling.key.legs);
  const leftSurface: Surface | undefined =
    left === undefined ? undefined : borne.surfaces.regions[left.region];
  const rightSurface: Surface | undefined =
    right === undefined ? undefined : borne.surfaces.regions[right.region];
  const collided: readonly AutoMovieHumanoidBone[] = humanColliderBones(borne);
  const extra: AutoMovieHumanoidBone[] = [];
  for (const surface of [leftSurface, rightSurface])
    if (
      surface !== undefined &&
      !collided.some((bone): boolean => bone === surface.bone) &&
      !extra.some((bone): boolean => bone === surface.bone)
    )
      extra.push(surface.bone);
  const mine: IAutoMovieResolvedBones = prepareResolveHumanTrunk(borne, [
    ...collided,
    ...extra,
  ])(keyed);
  const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    humanPostureHeading(keyed),
  );
  const inverse: IAutoMovieQuaternion | undefined =
    frame === undefined
      ? undefined
      : AutoMovieEngineQuaternion.inverse(frame.rotation);
  // Compose the borne key into this bearer's anchor once. The torso and
  // fitted leg joints keep this transform throughout the hold.
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(coupling.key.rotation, back),
  );
  const ownTurn: IAutoMovieQuaternion =
    inverse === undefined
      ? turn
      : AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(inverse, turn),
        );
  const origin: IAutoMovieVector3 =
    frame === undefined || inverse === undefined
      ? coupling.key.position
      : AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(
            coupling.key.position,
            frame.position,
          ),
        );
  const shapes: IAutoMovieMotionHumanColliders.IPlaced[] =
    placement(mine).map(
      (
        segment: IAutoMovieMotionHumanColliders.IPlaced,
      ): IAutoMovieMotionHumanColliders.IPlaced => ({
        ...segment,
        pose: {
          position: AutoMovieEngineVector3.add(
            origin,
            AutoMovieEngineQuaternion.rotateVector(
              ownTurn,
              segment.pose.position,
            ),
          ),
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(ownTurn, segment.pose.rotation),
          ),
        },
      }),
    );
  function at(
    contact: MaybeContact,
    surface: Surface | undefined,
    fingers: IAutoMovieVector3 | undefined,
  ): MaybeGrip {
    if (contact === undefined || surface === undefined) return null;
    const bone: IAutoMovieResolvedBone =
      mine[AutoMovieEngineBoneIndex[surface.bone]]!;
    const placed: IAutoMovieMotionHumanCarriedCouplingPose.IHold =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
        surface,
      )(bone);
    const point: IAutoMovieVector3 =
      contact.at ??
      AutoMovieEngineVector3.add(
        coupling.key.position,
        AutoMovieEngineQuaternion.rotateVector(
          coupling.key.rotation,
          AutoMovieEngineQuaternion.rotateVector(back, placed.point),
        ),
      );
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      coupling.key.rotation,
      AutoMovieEngineQuaternion.rotateVector(back, placed.normal),
    );
    return {
      point:
        frame === undefined || inverse === undefined
          ? point
          : AutoMovieEngineQuaternion.rotateVector(
              inverse,
              AutoMovieEngineVector3.subtract(point, frame.position),
            ),
      normal:
        inverse === undefined
          ? normal
          : AutoMovieEngineQuaternion.rotateVector(inverse, normal),
      ...(fingers === undefined
        ? {}
        : {
            forward: AutoMovieEngineQuaternion.rotateVector(
              ownTurn,
              AutoMovieEngineQuaternion.rotateVector(
                bone.worldRotation,
                fingers,
              ),
            ),
          }),
      clearance: {
        clear: shapes.filter(
          (segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
            segment.bone !== surface.bone,
        ),
        rests: shapes.filter(
          (segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
            segment.bone === surface.bone,
        ),
      },
    };
  }
  return {
    anchor,
    places: [
      at(left, leftSurface, row.holds[0]?.fingers),
      at(right, rightSurface, row.holds[1]?.fingers),
    ],
  };
}

/*
 * A region's frame on its bone.
 */
type Surface =
  IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion];

/*
 * A bearing contact when that hand is occupied.
 */
type MaybeContact = IAutoMovieMotionCoupling.IContact | undefined;

/*
 * A fitted grip when that hand is occupied.
 */
type MaybeGrip = IAutoMovieMotionHumanCarriedCouplingPose.IGrip | null;
