import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanHandToFaceRows,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionTarget,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { isHumanTargetTrunk } from "../../internal/trunk-pose/isHumanTargetTrunk";
import { prepareTouchRegionFrame } from "../../internal/touch-placement/prepareTouchRegionFrame";
import type { IHumanColliderPlacementPlaced } from "../../internal/collider-placement/IHumanColliderPlacementPlaced";
import { prepareHumanCollidersPlaced } from "../../internal/collider-placement/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { handToFaceSheet } from "./handToFaceSheet";

/*
 * The place a hand-to-face task aims a hand at, as a reader of the posture and
 * the action's second: the face region the row names, read on the performer's
 * own body, or the sheet held before the eyes when the row names no region.
 *
 * Over a carrier the face travels with the body, so the region is read on the
 * bones the posture of that instant gives: posed only when the region lies on a
 * bone the reader asks them for (a region on the trunk is read from the posture
 * itself). Limbs are fitted after the trunk and move no bone of the midline, so
 * a region on a midline bone is read with no limb fitted; a bone of a side
 * keeps the whole solve. A row that stands its effector upright reads the
 * region's normal level, so its tangent `up` is the world's up. A hand that
 * brings a held tool's flat face to the region (a phone's screen to the ear)
 * reads the normal the face rests on there: the supporting plane of the
 * region's collider nearest the region's own normal
 * (`AutoMovieEnginePhysics.physicalShapeSupportingNormal`), since a rigid face
 * square to any other normal cuts the body.
 * Parameter context: The action's context.
 * Parameter row: The task's row.
 * Parameter bones: The entry pose's bones, the reading of a performer no carrier
 * moves.
 * Parameter flat: The hand that brings a held tool's flat face to its region;
 * none when no hand does.
 * Returns: For a hand's side and the region it aims at (null for the sheet),
 * the place at a posture and a second of the action.
 */
export function prepareHandToFaceRegion(
  context: IAutoMovieMotionHumanActionContext,
  row: IAutoMovieMotionHumanHandToFaceRows.IRow,
  bones: IAutoMovieResolvedBones,
  flat?: AutoMovieHumanSide,
): (
  side: AutoMovieHumanSide,
  name: AutoMovieHumanoidRegion | null,
) => ReadPlace {
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const moving: boolean = context.carrier !== undefined;
  return (
    side: AutoMovieHumanSide,
    name: AutoMovieHumanoidRegion | null,
  ): ReadPlace => {
    if (name === null) return handToFaceSheet.preparePlace(context, side);

    // Bind the target and its fixed collider demand before sampling. Godot's
    // AnimationMixer resolves its track cache before _blend_process reads it
    // (scene/animation/animation_mixer.cpp).
    const target: IAutoMovieMotionTarget = { kind: "self", region: name };
    const bone: AutoMovieHumanoidBone = body.surfaces.regions[name].bone;
    const asked: readonly AutoMovieHumanoidBone[] = [bone];
    const lateral: boolean = MIDLINE[bone] === undefined;
    const placeCollider:
      | ReturnType<typeof prepareHumanCollidersPlaced<ISeat>>
      | undefined =
      flat === side
        ? prepareHumanCollidersPlaced(body, asked, prepareSeated)
        : undefined;
    // The bones are read off the posture of the moment only where a region off
    // the trunk or a collider asks for them (`touchRegionFrame`).
    const posed: boolean =
      moving &&
      (placeCollider !== undefined || !isHumanTargetTrunk(bone));
    const frameOf: ReturnType<typeof prepareTouchRegionFrame> =
      prepareTouchRegionFrame(context, target);
    const resolved: ReturnType<typeof prepareResolveHumanPosture> | undefined =
      posed ? prepareResolveHumanPosture(body, asked) : undefined;
    const posedBones: ReturnType<typeof preparePoseBones> | undefined = posed
      ? preparePoseBones(body, asked)
      : undefined;

    return (posture: IAutoMovieMotionHumanPosture, t: number): Place => {
      // Resolve only the requested world's bone on this instant's posture.
      const shown: IAutoMovieResolvedBones = posed
        ? posedBones!(
            resolved!(lateral ? posture : { ...posture, limbs: {} }).pose,
          )
        : bones;
      const touched: Place = frameOf(context.offset + t, posture, shown);
      const place: Place =
        placeCollider === undefined
          ? touched
          : {
              ...touched,
              normal: seat(touched, placeCollider(shown)[0]),
            };
      const level: number = Math.hypot(place.normal.x, place.normal.z);
      return row.level === true && level > 1e-6
        ? {
            ...place,
            normal: {
              x: place.normal.x / level,
              y: 0,
              z: place.normal.z / level,
            },
          }
        : place;
    };
  };
}

/*
 * The normal a flat face rests on at the region: the region's own turned onto
 * the nearest supporting plane of its collider there
 * (`AutoMovieEnginePhysics.preparePhysicalShapeSupportingNormal`). A plane rests
 * on the collider only where it leaves every shape of it behind; the region's
 * own normal is kept where none does, or the bone carries none.
 * Parameter segment: The collider segment of the region's bone.
 * Returns: The normal at a place of the region on the segment's placed pose.
 */
function prepareSeated(
  segment: IAutoMovieMotionHumanColliders.ISegment,
): ISeat {
  const supporting: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeSupportingNormal
  >[] = segment.shapes.map(
    (
      shape: IAutoMoviePhysicalShape,
    ): ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalShapeSupportingNormal
    > => AutoMovieEnginePhysics.preparePhysicalShapeSupportingNormal(shape),
  );
  const support: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeSupport
  >[] = segment.shapes.map(
    (
      shape: IAutoMoviePhysicalShape,
    ): ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeSupport> =>
      AutoMovieEnginePhysics.preparePhysicalShapeSupport(shape),
  );
  return (
    place: Place,
    pose: IAutoMovieRigidTransform,
    normal: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    let rested: IAutoMovieVector3 = normal;
    for (const toward of supporting) {
      const candidate: IAutoMovieVector3 = toward(pose, place.point, normal);
      if (
        (rested === normal ||
          AutoMovieEngineVector3.dot(candidate, normal) >
            AutoMovieEngineVector3.dot(rested, normal)) &&
        support.every(
          (
            other: ReturnType<
              typeof AutoMovieEnginePhysics.preparePhysicalShapeSupport
            >,
          ): boolean =>
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.subtract(
                other(pose, candidate),
                place.point,
              ),
              candidate,
            ) <= ROUNDING,
        )
      )
        rested = candidate;
    }
    return rested;
  };
}

/*
 * The normal a flat face rests on at a place, on the first placed segment of the
 * region's bone; the place's own, normalized, where none is placed.
 */
function seat(
  place: Place,
  part: IHumanColliderPlacementPlaced<ISeat> | undefined,
): IAutoMovieVector3 {
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    place.normal,
  );
  return part === undefined ? normal : part.prepared(place, part.pose, normal);
}

/*
 * What a segment prepared: the normal on its pose, from the place and the
 * place's normalized normal.
 */
type ISeat = (
  place: Place,
  pose: IAutoMovieRigidTransform,
  normal: IAutoMovieVector3,
) => IAutoMovieVector3;

/*
 * The bones of the midline, which no side owns.
 */
const MIDLINE: Readonly<Partial<Record<AutoMovieHumanoidBone, true>>> = {
  hips: true,
  spine: true,
  chest: true,
  upperChest: true,
  neck: true,
  head: true,
  jaw: true,
};

/*
 * The rounding a supporting plane is read within, metres: the held phone's
 * displayed check's own (`handToFaceHeldPhone`).
 */
const ROUNDING: number = 1e-8;

type Place = Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">;

type ReadPlace = (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => Place;
