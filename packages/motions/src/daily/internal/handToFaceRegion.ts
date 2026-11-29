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
  IAutoMovieVector3,
} from "@automovie/interface";

import { touchRegionFrame } from "../../compose/internal/touchRegionFrame";
import { HumanColliders } from "../../posture/internal/HumanColliders";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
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
export function handToFaceRegion(
  context: IAutoMovieMotionHumanActionContext,
  row: IAutoMovieMotionHumanHandToFaceRows.IRow,
  bones: ReturnType<typeof poseBones>,
  flat?: AutoMovieHumanSide,
): (
  side: AutoMovieHumanSide,
  name: AutoMovieHumanoidRegion | null,
) => (
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
) => Pick<IAutoMovieMotionHumanTarget.IPlace, HandToFaceRegionResult> {
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  // With no carrier the region is read on the entry's bones at every
  // instant, so its seat is read once per region.
  const still: Map<AutoMovieHumanoidRegion, IAutoMovieVector3> = new Map();
  return (side: AutoMovieHumanSide, name: AutoMovieHumanoidRegion | null) =>
    (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): Pick<IAutoMovieMotionHumanTarget.IPlace, HandToFaceRegionResult2> => {
      if (name === null) return handToFaceSheet.place(context, posture, side);
      let shown: ReturnType<typeof poseBones> | undefined;
      const read: () => ReturnType<typeof poseBones> =
        context.carrier === undefined
          ? (): ReturnType<typeof poseBones> => bones
          : (): ReturnType<typeof poseBones> => {
              // Only the region's bone is read: the solve and the forward
              // kinematics are asked for it alone, whose frame equals the
              // whole resolution's (`resolveHumanPosture.seeded`).
              const bone: AutoMovieHumanoidBone =
                body.surfaces.regions[name].bone;
              const asked: ReadonlySet<AutoMovieHumanoidBone> =
                new Set<AutoMovieHumanoidBone>([bone]);
              shown ??= poseBones(
                body,
                resolveHumanPosture.seeded(
                  body,
                  /^(left|right)/.test(bone)
                    ? posture
                    : { ...posture, limbs: {} },
                  undefined,
                  undefined,
                  undefined,
                  asked,
                ).pose,
                undefined,
                asked,
              );
              return shown;
            };
      const touched: Pick<
        IAutoMovieMotionHumanTarget.IPlace,
        HandToFaceRegionPlace
      > = touchRegionFrame(
        context,
        { kind: "self", region: name } satisfies IAutoMovieMotionTarget,
        context.start + seconds,
        posture,
        read,
      );
      const place: Pick<
        IAutoMovieMotionHumanTarget.IPlace,
        HandToFaceRegionPlace
      > =
        flat !== side
          ? touched
          : {
              ...touched,
              normal:
                (context.carrier === undefined ? still.get(name) : undefined) ??
                seated(name, touched, read()),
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

  // The normal a flat face rests on at the region: the region's own turned
  // onto the nearest supporting plane of its collider there
  // (`AutoMovieEnginePhysics.physicalShapeSupportingNormal`). A plane rests
  // on the collider only where it leaves every shape of it behind; the
  // region's own normal is kept where none does, or the bone carries none.
  function seated(
    name: AutoMovieHumanoidRegion,
    place: Pick<IAutoMovieMotionHumanTarget.IPlace, HandToFaceRegionPlace>,
    shown: ReturnType<typeof poseBones>,
  ): IAutoMovieVector3 {
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      place.normal,
    );
    const bone: AutoMovieHumanoidBone = body.surfaces.regions[name].bone;
    const part: IAutoMovieMotionHumanColliders.IPlaced | undefined =
      HumanColliders.placed(body, shown).find(
        (placed: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
          placed.bone === bone,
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
    if (context.carrier === undefined) still.set(name, rested);
    return rested;
  }
}

/*
 * The rounding a supporting plane is read within, metres: the held phone's
 * displayed check's own (`handToFaceHeldPhone`).
 */
const ROUNDING: number = 1e-8;

/*
 * The alternatives of `HandToFaceRegionPlace`'s site.
 */
type HandToFaceRegionPlace = "point" | "normal";

/*
 * The alternatives of `HandToFaceRegionResult2`'s site.
 */
type HandToFaceRegionResult2 = "point" | "normal";

/*
 * The alternatives of `HandToFaceRegionResult`'s site.
 */
type HandToFaceRegionResult = "point" | "normal";
