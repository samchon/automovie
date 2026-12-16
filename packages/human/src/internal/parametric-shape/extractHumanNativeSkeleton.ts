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

import { AutoMovieHumanF1Centres } from "../native-body/f1/AutoMovieHumanF1Centres";
import { AutoMovieHumanF1Placement } from "../native-body/f1/AutoMovieHumanF1Placement";
import { AutoMovieHumanF1SegmentLengths } from "../native-body/f1/AutoMovieHumanF1SegmentLengths";
import type { AutoMovieHumanPathRuns } from "../../generation/body/surface/AutoMovieHumanPathRuns";
import { admitHumanChainTopology } from "../kinematics/chain-topology/admitHumanChainTopology";
import { HUMAN_F1_NATIVE_CALIBRATION_WALL } from "../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_WALL";
import { humanF1NativeCalibrationRatio } from "../calibration/f1-native-calibration/humanF1NativeCalibrationRatio";
import { humanConicLoftAxis } from "../conic/conic-loft/humanConicLoftAxis";
import { humanPathRunsIdentity } from "../kinematics/path-runs/humanPathRunsIdentity";
import { humanSegmentFrameUnit } from "../kinematics/segment-frame/humanSegmentFrameUnit";
import { humanMaterialPathCreate } from "../kinematics/material-path/humanMaterialPathCreate";
import { measureHumanShoulderReach } from "../native-body/native-scaling/measureHumanShoulderReach";
import { humanF1PlacementFrame } from "../native-body/f1-placement/humanF1PlacementFrame";
import { AutoMovieHumanF1Placing } from "../native-body/f1/AutoMovieHumanF1Placing";
import { buildHumanWallScaleProfile } from "../native-body/native-scaling/buildHumanWallScaleProfile";
import { placeHumanHeadAttachments } from "../native-body/native-scaling/placeHumanHeadAttachments";
import { prepareHumanWallPoint } from "../native-body/native-scaling/prepareHumanWallPoint";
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
 * 1. Share the segment lengths, hip span and topology admission with full
 *    placement, then compose frames without evaluating the body families.
 * 2. When `reference` supplies the neutral `zero` fields and `original`
 *    assembly, applies `buildHumanWallScaleProfile` + `humanF1TrunkLengthMap` +
 *    `readHumanEyeChamberLandmarks` + `computeHumanEyeChamberShift` to update
 *    `frames.get("eye").origin` identically to `buildHumanF1Native.ts:709-730`,
 *    keeping `leftEye`, `rightEye`, and the `head` OC-C2 pivot synchronized
 *    within `1e-6 m` under `wall.headSkin` edits.
 *
 * @param fields Complete native material inputs.
 * @param reference Optional reference context enabling wall-coupled eye and ear placement.
 * @returns The admitted scaled chain and the exact segment rest frames.
 */
export function extractHumanNativeSkeleton(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
  reference?: IHumanNativeSkeletonReference,
): IHumanNativeSkeletonRest {
  const chain: readonly IAutoMovieHumanSegmentJoint[] =
    AutoMovieHumanF1SegmentLengths.supportedChain(fields);
  const boneFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame> =
    AutoMovieHumanF1Placement.frames(
      undefined,
      admitHumanChainTopology(AutoMovieHumanF1Placing.CHAIN, chain),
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
  const shoulderRatio: number =
    measureHumanShoulderReach(boneFrames) /
    measureHumanShoulderReach(reference.original.frames);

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
  const trunkMap: AutoMovieHumanPathRuns.IMap = humanF1TrunkLengthMap(
    boneFrames,
    crown,
  );

  const personSkinPoint: (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple =
    trunkMap === humanPathRunsIdentity && placedTrunk === trunkPrior
      ? prepareHumanWallPoint(trunkRefAxis, wall, {
          type: "reference",
          origin: trunkRefFrame.origin,
          tangent: trunkTangent,
        })
      : prepareHumanWallPoint(humanMaterialPathCreate(humanConicLoftAxis(placedTrunk), trunkMap), wall, {
          type: "placed",
          distanceAtZero: trunkMap(0),
          preimage: (distance: number): number =>
            humanF1TrunkLengthPreimage(trunkMap, distance),
        });
  return {
    chain,
    frames: placeHumanHeadAttachments(boneFrames, reference.eyeParams, personSkinPoint)
      .frames,
  };
}
