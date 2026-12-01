import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanSide,
  IAutoMovieEntry,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanHandToFaceRows,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionTarget,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { touchRegionFrame } from "../../compose/internal/touchRegionFrame";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { handToFaceSheet } from "./handToFaceSheet";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";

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
export function handToFaceRegion(
  context: IAutoMovieMotionHumanActionContext,
  row: IAutoMovieMotionHumanHandToFaceRows.IRow,
  bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  flat?: AutoMovieHumanSide,
): (
  side: AutoMovieHumanSide,
  name: AutoMovieHumanoidRegion | null,
) => ReadPlace {
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const moving: boolean = context.carrier !== undefined;
  // With no carrier the region is read on the entry's bones at every
  // instant, so its seat is read once per region.
  const still: IAutoMovieEntry<AutoMovieHumanoidRegion, IAutoMovieVector3>[] = [];
  return (
    side: AutoMovieHumanSide,
    name: AutoMovieHumanoidRegion | null,
  ): ReadPlace => {
    if (name === null)
      return (posture: IAutoMovieMotionHumanPosture): Place =>
        handToFaceSheet.place(context, posture, side);

    // Bind the target and its fixed collider demand before sampling. Godot's
    // AnimationMixer resolves its track cache before _blend_process reads it
    // (scene/animation/animation_mixer.cpp).
    const target: IAutoMovieMotionTarget = { kind: "self", region: name };
    const bone: AutoMovieHumanoidBone = body.surfaces.regions[name].bone;
    const asked: ReadonlySet<AutoMovieHumanoidBone> = new Set([bone]);
    const lateral: boolean = /^(left|right)/.test(bone);
    const placeCollider:
      | ReturnType<typeof prepareHumanCollidersPlaced>
      | undefined =
      flat === side ? prepareHumanCollidersPlaced(body, asked) : undefined;

    return (posture: IAutoMovieMotionHumanPosture, seconds: number): Place => {
      let shown: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> | undefined;
      function read(): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
        if (!moving) return bones;
        // Resolve only the requested world's bone on this instant's posture.
        return (shown ??= poseBones(
          body,
          resolveHumanPosture(
            body,
            lateral ? posture : { ...posture, limbs: {} },
            undefined,
            undefined,
            undefined,
            asked,
          ).pose,
          undefined,
          asked,
        ));
      }
      const touched: Place = touchRegionFrame(
        context,
        target,
        context.start + seconds,
        posture,
        read,
      );
      const place: Place =
        placeCollider === undefined
          ? touched
          : {
              ...touched,
              normal:
                (moving ? undefined : still.find((entry: IAutoMovieEntry<AutoMovieHumanoidRegion, IAutoMovieVector3>): boolean => entry.key === name)?.value) ??
                seated(name, touched, placeCollider(read())[0]),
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

  // The normal a flat face rests on at the region: the region's own turned
  // onto the nearest supporting plane of its collider there
  // (`AutoMovieEnginePhysics.physicalShapeSupportingNormal`). A plane rests
  // on the collider only where it leaves every shape of it behind; the
  // region's own normal is kept where none does, or the bone carries none.
  function seated(
    name: AutoMovieHumanoidRegion,
    place: Place,
    part: IAutoMovieMotionHumanColliders.IPlaced | undefined,
  ): IAutoMovieVector3 {
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      place.normal,
    );
    let rested: IAutoMovieVector3 = normal;
    for (const shape of part?.shapes ?? []) {
      const candidate: IAutoMovieVector3 =
        AutoMovieEnginePhysics.physicalShapeSupportingNormal(
          part!.pose,
          shape,
          place.point,
          normal,
        );
      if (
        (rested === normal ||
          AutoMovieEngineVector3.dot(candidate, normal) >
            AutoMovieEngineVector3.dot(rested, normal)) &&
        part!.shapes.every(
          (other: IAutoMoviePhysicalShape): boolean =>
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.subtract(
                AutoMovieEnginePhysics.physicalShapeSupport(
                  part!.pose,
                  other,
                  candidate,
                ),
                place.point,
              ),
              candidate,
            ) <= ROUNDING,
        )
      )
        rested = candidate;
    }
    if (!moving) {
const at: number = still.findIndex((entry: IAutoMovieEntry<AutoMovieHumanoidRegion, IAutoMovieVector3>): boolean => entry.key === name);
const next: IAutoMovieEntry<AutoMovieHumanoidRegion, IAutoMovieVector3> = { key: name, value: rested };
if (at < 0) still.push(next);
else still[at] = next;
}
    return rested;
  }
}

/*
 * The rounding a supporting plane is read within, metres: the held phone's
 * displayed check's own (`handToFaceHeldPhone`).
 */
const ROUNDING: number = 1e-8;

type Place = Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">;

type ReadPlace = (
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
) => Place;
