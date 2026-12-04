import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveHumanTrunk } from "../../internal/trunk-pose/prepareResolveHumanTrunk";
import { prepareHumanFrameLocal } from "../../internal/reference-frames/prepareHumanFrameLocal";
import { prepareHumanFramePoint } from "../../internal/reference-frames/prepareHumanFramePoint";
import { HandToFaceSheetData } from "./HandToFaceSheetData";

/*
 * The bones a sheet's place reads on a posture, and the point between the eyes.
 * Parameter context: The body.
 * Parameter side: The hand.
 * Returns: For the posture so far, whose trunk carries the eyes and the
 * shoulder, the bones and the eyes' midpoint.
 */
function prepareSight(
  context: Pick<IAutoMovieMotionHumanActionContext, "body">,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => ISight {
  const requested: (typeof HandToFaceSheetData.SIGHT)[AutoMovieHumanSide] =
    HandToFaceSheetData.SIGHT[side];
  const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(context.body, requested);
  return (posture: IAutoMovieMotionHumanPosture): ISight => {
    const bones: IAutoMovieResolvedBones = trunk(posture);
    const eyes: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        bones[AutoMovieEngineBoneIndex.leftEye]!.worldPosition,
        bones[AutoMovieEngineBoneIndex.rightEye]!.worldPosition,
      ),
      0.5,
    );
    return { bones, eyes };
  };
}

/*
 * Where a held sheet is read: where the holding hand, its upper arm hanging
 * from the shoulder and its forearm swung up about the elbow, meets the reading
 * distance from the eyes, in front of its own shoulder, facing back at the
 * eyes. During a walk the preferred point instead follows the calibrated
 * head-relative gaze at the walking viewing distance (Table 1,
 * doi:10.1007/s00221-021-06267-6), provided it lies forward and within the
 * arm's reach. The line from the eyes to that place is the whole line of sight;
 * how it splits between the head and the eyes is `head`'s.
 * Parameter context: The body.
 * Parameter side: The hand.
 * Returns: For the posture so far, and the bones and eyes it gives
 * (`prepareSight`), the place.
 */
function prepareLay(
  context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  sight: ISight,
) => Pick<IAutoMovieMotionHumanTarget.IPlace, OfResult> {
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    context.body.measure;
  const walking: boolean = context.carrier?.name === "walk";
  const upperArm: number = UPPER_ARM[side];
  const reach: number = m.upperArm + m.forearm + m.hand / 2;
  const r: number = m.forearm + m.hand / 2;
  return (
    posture: IAutoMovieMotionHumanPosture,
    { bones, eyes }: ISight,
  ): Pick<IAutoMovieMotionHumanTarget.IPlace, OfResult> => {
    if (walking) {
      const sight: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        bones[AutoMovieEngineBoneIndex.head]!.worldRotation,
        HandToFaceSheetData.WALK_SIGHT,
      );
      const viewed: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        eyes,
        AutoMovieEngineVector3.scale(sight, HandToFaceSheetData.WALK_DISTANCE),
      );
      const upper: IAutoMovieVector3 = bones[upperArm]!.worldPosition;
      const heading: IAutoMovieVector3 = prepareHumanFrameLocal({
        origin: upper,
        yaw: posture.yaw,
      })(viewed);
      if (
        heading.z > 0 &&
        AutoMovieEngineVector3.distance(upper, viewed) <= reach
      )
        return {
          point: viewed,
          normal: AutoMovieEngineVector3.scale(sight, -1),
        };
    }
    const frame: IAutoMovieMotionHumanFrame = {
      origin: { x: 0, y: 0, z: 0 },
      yaw: posture.yaw,
    };
    const inFrame: ReturnType<typeof prepareHumanFrameLocal> =
      prepareHumanFrameLocal(frame);
    const shoulder: IAutoMovieVector3 = inFrame(bones[upperArm]!.worldPosition);
    const e: IAutoMovieVector3 = inFrame(eyes);

    // The hanging elbow, and the circle the hand sweeps about it in the
    // vertical plane along the heading through it.
    const elbow: IAutoMovieVector3 = {
      ...shoulder,
      y: shoulder.y - m.upperArm,
    };

    // The reading distance's sphere about the eyes, cut by that plane.
    const across: number = e.x - elbow.x;
    const R: number = Math.sqrt(
      Math.max(
        0,
        handToFaceSheet.READING * handToFaceSheet.READING - across * across,
      ),
    );
    const dy: number = e.y - elbow.y;
    const dz: number = e.z - elbow.z;
    const d: number = Math.hypot(dy, dz);
    let y: number;
    let z: number;
    if (d > 0 && d <= R + r && d >= Math.abs(R - r)) {
      // Two circles' intersection: along the centres' line a, across it h,
      // the forward one of the two.
      const a: number = (r * r - R * R + d * d) / (2 * d);
      const h: number = Math.sqrt(Math.max(0, r * r - a * a));
      const uy: number = dy / d;
      const uz: number = dz / d;
      const ny: number = -uz;
      const nz: number = uy;
      const sign: number = nz >= 0 ? 1 : -1;
      y = elbow.y + a * uy + sign * h * ny;
      z = elbow.z + a * uz + sign * h * nz;
    } else {
      // Out of the arm's reach of the distance: the hand as near the eyes
      // as its circle comes.
      const scale: number = d > 0 ? r / d : 0;
      y = elbow.y + dy * scale;
      z = elbow.z + (d > 0 ? dz * scale : r);
    }
    const point: IAutoMovieVector3 = prepareHumanFramePoint(frame)({
      x: elbow.x,
      y,
      z,
    });
    return {
      point,
      normal: AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(eyes, point),
      ),
    };
  };
}

/*
 * Where a hand-to-face task holds a sheet to be read: the one task whose place
 * is not a region of the face but a point before the eyes, split from
 * `handToFace` so each file holds one responsibility.
 */
export namespace handToFaceSheet {
  /*
   * Where the held sheet is read (`prepareLay`).
   * Parameter context: The body.
   * Parameter side: The hand.
   * Returns: For the posture so far, whose trunk carries the eyes and the
   * shoulder, the place.
   */
  export function preparePlace(
    context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
    side: AutoMovieHumanSide,
  ): (
    posture: IAutoMovieMotionHumanPosture,
  ) => Pick<IAutoMovieMotionHumanTarget.IPlace, OfResult> {
    const sight: ReturnType<typeof prepareSight> = prepareSight(context, side);
    const lay: ReturnType<typeof prepareLay> = prepareLay(context, side);
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): Pick<IAutoMovieMotionHumanTarget.IPlace, OfResult> =>
      lay(posture, sight(posture));
  }

  /*
   * The reading distance from the eyes to a held text, metres (Bababekova et
   * al. 2011, mean for text).
   */
  export const READING: number = 0.362;

  /*
   * The head's flexion while reading a handheld text, degrees: 35, inside the
   * 33 to 45 degrees of neck and head flexion Lee et al. 2015 measured.
   */
  export const HEAD: number = 35;

  /*
   * The eye's largest depression in its head, degrees: the mean downgaze range
   * of 261 healthy subjects measured photographically, 47.1 (Lee et al. 2019,
   * Eye 33:1145, "Differences in eye movement range based on age and gaze
   * direction").
   */
  export const EYE_DOWN: number = 47.1;

  /*
   * The head's flexion for reading a held sheet, degrees: the measured reading
   * flexion (`HEAD`), and more only where the line of sight to the sheet (`of`)
   * falls further below the head than the eye can turn (`EYE_DOWN`), the rest
   * of it then carried by the head.
   * Parameter context: The body.
   * Parameter side: The reading hand.
   * Returns: For the entry posture, whose eyes and shoulder place the sheet,
   * degrees of flexion, positive down.
   */
  export function prepareHead(
    context: Pick<IAutoMovieMotionHumanActionContext, HeadContext>,
    side: AutoMovieHumanSide,
  ): (posture: IAutoMovieMotionHumanPosture) => number {
    const sight: ReturnType<typeof prepareSight> = prepareSight(context, side);
    const lay: ReturnType<typeof prepareLay> = prepareLay(context, side);
    return (posture: IAutoMovieMotionHumanPosture): number => {
      const seen: ISight = sight(posture);
      const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        lay(posture, seen).point,
        seen.eyes,
      );
      const down: number =
        (Math.atan2(-line.y, Math.hypot(line.x, line.z)) * 180) / Math.PI;
      return Math.max(HEAD, down - EYE_DOWN);
    };
  }
}

/*
 * The holding shoulder's bone, by the holding side.
 */
const UPPER_ARM: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieEngineBoneIndex.leftUpperArm,
  right: AutoMovieEngineBoneIndex.rightUpperArm,
};

/*
 * The bones of a sheet's place and the midpoint between the eyes.
 */
interface ISight {
  bones: IAutoMovieResolvedBones;
  eyes: IAutoMovieVector3;
}

/*
 * The alternatives of `HeadContext`'s site.
 */
type HeadContext = "body" | "carrier";

/*
 * The alternatives of `OfResult`'s site.
 */
type OfResult = "point" | "normal";

/*
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "body" | "carrier";
