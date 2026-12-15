import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { AutoMovieHumanF1Centres } from "../../generation/f1/AutoMovieHumanF1Centres";
import { AutoMovieHumanF1Placement } from "../../generation/f1/AutoMovieHumanF1Placement";
import { AutoMovieHumanF1SegmentLengths } from "../../generation/f1/AutoMovieHumanF1SegmentLengths";
import type { AutoMovieHumanPathRuns } from "../../generation/body/surface/AutoMovieHumanPathRuns";
import { AutoMovieHumanChainTopology } from "../../generation/internal/AutoMovieHumanChainTopology";
import { AutoMovieHumanHipSupportPlacement } from "../../generation/internal/AutoMovieHumanHipSupportPlacement";
import { HUMAN_F1_NATIVE_CALIBRATION_WALL } from "../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_WALL";
import { humanF1NativeCalibrationRatio } from "../calibration/f1-native-calibration/humanF1NativeCalibrationRatio";
import { humanConicLoftAxis } from "../conic/conic-loft/humanConicLoftAxis";
import { HUMAN_F1_EYE_PARAMS } from "../head/HUMAN_F1_EYE_PARAMS";
import { readHumanEyeChamberLandmarks } from "../head/eye-construction/readHumanEyeChamberLandmarks";
import { humanPathRunsIdentity } from "../kinematics/path-runs/humanPathRunsIdentity";
import { humanSegmentFrameUnit } from "../kinematics/segment-frame/humanSegmentFrameUnit";
import { humanF1NativePathTrunk } from "../native-body/f1-native-path/humanF1NativePathTrunk";
import { humanF1PlacementFrame } from "../native-body/f1-placement/humanF1PlacementFrame";
import { AutoMovieHumanF1Placing } from "../../generation/f1/AutoMovieHumanF1Placing";
import { buildHumanWallScaleProfile } from "../native-body/native-scaling/buildHumanWallScaleProfile";
import { computeHumanEyeChamberShift } from "../native-body/native-scaling/computeHumanEyeChamberShift";
import { humanF1TrunkLengthMap } from "../trunk/f1-trunk-length/humanF1TrunkLengthMap";
import { humanF1TrunkLengthPreimage } from "../trunk/f1-trunk-length/humanF1TrunkLengthPreimage";
import type { IHumanNativeSkeletonReference } from "./IHumanNativeSkeletonReference";
import type { IHumanNativeSkeletonRest } from "./IHumanNativeSkeletonRest";

/**
 * Extract the exact skeleton rest configuration of the native field path as
 * one standalone operation: the segment-length chain, the hip support,
 * reference-pose frame composition, and (when `reference` is provided) the
 * closed-form cranial-wall eye-chamber transport (`computeHumanEyeChamberShift`),
 * with no source law, loft or mesh generated (#5154).
 *
 * Mirrors `AutoMovieHumanF1.nativeFrom` and `buildHumanF1Native.ts` call for
 * call:
 * 1. `AutoMovieHumanF1SegmentLengths.chain(fields.lengths)` ->
 *    `AutoMovieHumanHipSupportPlacement.place(..., "femur")` ->
 *    `AutoMovieHumanChainTopology.admit` -> `AutoMovieHumanF1Placement.frames`.
 * 2. When `reference` supplies the neutral `zero` fields and `original`
 *    assembly, applies `buildHumanWallScaleProfile` + `humanF1TrunkLengthMap` +
 *    `readHumanEyeChamberLandmarks` + `computeHumanEyeChamberShift` to update
 *    `frames.get("eye").origin` identically to `buildHumanF1Native.ts:709-730`,
 *    keeping `leftEye`, `rightEye`, and the `head` OC-C2 pivot synchronized
 *    within `1e-6 m` under `wall.headSkin` edits.
 *
 * @param fields Complete native material inputs.
 * @param reference Optional reference context enabling wall-coupled eye shift.
 * @returns The admitted scaled chain and the exact segment rest frames.
 */
export function extractHumanNativeSkeleton(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
  reference?: IHumanNativeSkeletonReference,
): IHumanNativeSkeletonRest {
  const chain: readonly IAutoMovieHumanSegmentJoint[] =
    AutoMovieHumanHipSupportPlacement.place(
      fields,
      AutoMovieHumanF1SegmentLengths.chain(fields.lengths),
      "femur",
    );
  const boneFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame> =
    AutoMovieHumanF1Placement.frames(
      undefined,
      AutoMovieHumanChainTopology.admit(AutoMovieHumanF1Placing.CHAIN, chain),
    );
  if (
    reference === undefined ||
    !boneFrames.has("eye") ||
    !boneFrames.has("head")
  ) {
    return { chain, frames: boneFrames };
  }

  const wallSites: readonly (readonly [
    keyof IAutoMovieHumanF1NativeLaw.IFields["wall"],
    number,
  ])[] = reference.wallSites ?? HUMAN_F1_NATIVE_CALIBRATION_WALL;
  const originalHumerusZ: number = humanF1PlacementFrame(
    "humerus",
    reference.original.frames,
  ).origin[2];
  const shoulderRatio: number =
    humanF1PlacementFrame("humerus", boneFrames).origin[2] / originalHumerusZ;

  let wallUnchanged: boolean = shoulderRatio === 1;
  if (wallUnchanged) {
    for (const [name] of wallSites) {
      if (
        fields.wall[name].depth !== reference.zero.wall[name].depth ||
        fields.wall[name].breadth !== reference.zero.wall[name].breadth
      ) {
        wallUnchanged = false;
        break;
      }
    }
  }
  if (wallUnchanged) return { chain, frames: boneFrames };

  const trunkPrior: IAutoMovieHumanConicLoft.IFamily =
    reference.original.body.trunk;
  const trunkRefAxis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(trunkPrior);
  const trunkRefFrame: IAutoMovieLoftSectionFrame = trunkRefAxis.at(0);
  const trunkTangent: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieCoreSolidVector.cross(trunkRefFrame.v, trunkRefFrame.u),
  );
  const shoulderStation: number = AutoMovieCoreSolidVector.dot(
    AutoMovieCoreSolidVector.sub(
      humanF1PlacementFrame("humerus", reference.original.frames).origin,
      trunkRefFrame.origin,
    ),
    trunkTangent,
  );
  const wall: (station: number) => AutoMovieVector2Tuple =
    buildHumanWallScaleProfile(
      wallSites.map(
        ([name, station]): readonly [number, AutoMovieVector2Tuple] => [
          station,
          humanF1NativeCalibrationRatio(
            fields.wall[name],
            reference.zero.wall[name],
          ),
        ],
      ),
      shoulderStation,
      shoulderRatio,
    );

  const placedTrunk: IAutoMovieHumanConicLoft.IFamily =
    reference.reposeTrunk !== undefined
      ? reference.reposeTrunk(trunkPrior, boneFrames, fields, chain)
      : AutoMovieHumanF1Placement.repose(
          trunkPrior,
          boneFrames,
          (name: string): AutoMovieVector3Tuple =>
            AutoMovieHumanF1Centres.local(name, fields.lengths, chain),
        ).family;
  const crown: AutoMovieVector3Tuple = placedTrunk
    .centres[1]! as AutoMovieVector3Tuple;
  const rootMove: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
    humanF1PlacementFrame("pelvis", boneFrames).origin,
    humanF1PlacementFrame("pelvis", reference.original.frames).origin,
  );
  const unmoved: boolean =
    rootMove[0] === 0 && rootMove[1] === 0 && rootMove[2] === 0;
  const trunkMap: AutoMovieHumanPathRuns.IMap = humanF1TrunkLengthMap(
    boneFrames,
    crown,
  );
  const trunkPath: IAutoMovieViewAxis.IAxis = humanF1NativePathTrunk(
    placedTrunk,
    boneFrames,
  );

  function skinPoint(point: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    const station: number = AutoMovieCoreSolidVector.dot(
      AutoMovieCoreSolidVector.sub(point, trunkRefFrame.origin),
      trunkTangent,
    );
    const frame: IAutoMovieLoftSectionFrame = trunkRefAxis.at(station);
    const [a, b]: AutoMovieVector2Tuple = wall(station);
    const local: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
      point,
      frame.origin,
    );
    return AutoMovieCoreSolidVector.add(
      point,
      AutoMovieCoreSolidVector.add(
        AutoMovieCoreSolidVector.scale(
          frame.u,
          (a - 1) * AutoMovieCoreSolidVector.dot(local, frame.u),
        ),
        AutoMovieCoreSolidVector.scale(
          frame.v,
          (b - 1) * AutoMovieCoreSolidVector.dot(local, frame.v),
        ),
      ),
    );
  }

  function personSkinPoint(
    point: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    if (trunkMap === humanPathRunsIdentity && unmoved) return skinPoint(point);
    const origin: AutoMovieVector3Tuple = trunkPath.at(0).origin;
    const along: AutoMovieVector3Tuple = humanSegmentFrameUnit(
      AutoMovieCoreSolidVector.sub(trunkPath.at(1).origin, origin),
    );
    const station: number = humanF1TrunkLengthPreimage(
      trunkMap,
      AutoMovieCoreSolidVector.dot(
        AutoMovieCoreSolidVector.sub(point, origin),
        along,
      ),
    );
    const frame: IAutoMovieLoftSectionFrame = trunkPath.at(station);
    const [a, b]: AutoMovieVector2Tuple = wall(station);
    const local: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
      point,
      frame.origin,
    );
    return AutoMovieCoreSolidVector.add(
      point,
      AutoMovieCoreSolidVector.add(
        AutoMovieCoreSolidVector.scale(
          frame.u,
          (a - 1) * AutoMovieCoreSolidVector.dot(local, frame.u),
        ),
        AutoMovieCoreSolidVector.scale(
          frame.v,
          (b - 1) * AutoMovieCoreSolidVector.dot(local, frame.v),
        ),
      ),
    );
  }

  const [apex, lens]: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] =
    readHumanEyeChamberLandmarks(
      { frames: boneFrames },
      reference.eyeParams ?? HUMAN_F1_EYE_PARAMS,
    );
  const headForward: AutoMovieVector3Tuple = humanF1PlacementFrame(
    "head",
    boneFrames,
  ).axes[0];
  const eyeShift: AutoMovieVector3Tuple = computeHumanEyeChamberShift(
    apex,
    lens,
    personSkinPoint,
    headForward,
  );
  if (eyeShift[0] === 0 && eyeShift[1] === 0 && eyeShift[2] === 0)
    return { chain, frames: boneFrames };

  const eye: IAutoMovieHumanSegmentFrame = humanF1PlacementFrame(
    "eye",
    boneFrames,
  );
  const shifted: Map<string, IAutoMovieHumanSegmentFrame> = new Map(boneFrames);
  shifted.set("eye", {
    ...eye,
    origin: AutoMovieCoreSolidVector.add(eye.origin, eyeShift),
  });
  return { chain, frames: shifted };
}
