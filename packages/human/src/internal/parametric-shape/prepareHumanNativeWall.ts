import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanNativeFields,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import type { AutoMovieHumanPathRuns } from "../../generation/body/surface/AutoMovieHumanPathRuns";
import { humanConicLoftAxis } from "../conic/conic-loft/humanConicLoftAxis";
import { humanMaterialPathCreate } from "../kinematics/material-path/humanMaterialPathCreate";
import { humanPathRunsIdentity } from "../kinematics/path-runs/humanPathRunsIdentity";
import { humanSegmentFrameUnit } from "../kinematics/segment-frame/humanSegmentFrameUnit";
import { buildHumanWallScaleProfile } from "../native-body/native-scaling/buildHumanWallScaleProfile";
import { humanCaliperRatios } from "../native-body/native-scaling/humanCaliperRatios";
import { placeHumanHeadAttachments } from "../native-body/native-scaling/placeHumanHeadAttachments";
import { prepareHumanWallPoint } from "../native-body/native-scaling/prepareHumanWallPoint";
import { resolveHumanPlacementFrame } from "../native-body/placement/resolveHumanPlacementFrame";
import { humanNativeScaleProfileConstant } from "../shape-curves/native-scale-profile/humanNativeScaleProfileConstant";
import type { IHumanModeAOwnerUpdate } from "./IHumanModeAOwnerUpdate";
import type { IHumanNativeShapeProvider } from "./IHumanNativeShapeProvider";
import type { IHumanNativeSkeletonReference } from "./IHumanNativeSkeletonReference";
import type { IHumanNativeSkeletonRest } from "./IHumanNativeSkeletonRest";

/** Prepare the reference section once for both wall deformation and attachments. */
export function prepareHumanNativeWall(
  reference: IHumanNativeSkeletonReference,
  provider: IHumanNativeShapeProvider,
  wallSites: typeof provider.calibration.wall,
) {
  const { original, zero, eyeParams }: IHumanNativeSkeletonReference = reference;
  const trunkPrior: IAutoMovieHumanConicLoft.IFamily = original.body.trunk;
  const trunkRefAxis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(trunkPrior);
  const trunkRefFrame: IAutoMovieLoftSectionFrame = trunkRefAxis.at(0);
  const trunkRefTangent: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieGeometrySolidVector.cross(trunkRefFrame.v, trunkRefFrame.u),
  );
  const originalHumerusOrigin: AutoMovieVector3Tuple = resolveHumanPlacementFrame(
    "humerus",
    original.frames,
  ).origin;
  const shoulderStation: number = AutoMovieGeometrySolidVector.dot(
    AutoMovieGeometrySolidVector.sub(originalHumerusOrigin, trunkRefFrame.origin),
    trunkRefTangent,
  );

  const unityScale: IHumanModeAOwnerUpdate["scale"] =
    humanNativeScaleProfileConstant([1, 1]);
  function resolve(
    fields: IAutoMovieHumanNativeFields,
    boneFrames: IHumanNativeSkeletonRest["frames"],
    placedTrunk: IAutoMovieHumanConicLoft.IFamily,
    skeletonSame: boolean,
    wallSame: boolean,
    shoulderRatio: number,
  ): IHumanModeAOwnerUpdate & Pick<IHumanNativeSkeletonRest, "frames"> {
    const trunkMap: AutoMovieHumanPathRuns.IMap = skeletonSame
      ? humanPathRunsIdentity
      : provider.trunkMap(
          boneFrames,
          placedTrunk.centres[1]! as AutoMovieVector3Tuple,
        );
    const trunkAxis: IAutoMovieViewAxis.IAxis = skeletonSame
      ? trunkRefAxis
      : humanMaterialPathCreate(humanConicLoftAxis(placedTrunk), trunkMap);

    const trunkScale: (station: number) => AutoMovieVector2Tuple =
      wallSame && shoulderRatio === 1
        ? unityScale
        : buildHumanWallScaleProfile(
            wallSites.map(
              ([name, station]): readonly [number, AutoMovieVector2Tuple] => [
                station,
                humanCaliperRatios(fields.wall[name], zero.wall[name]),
              ],
            ),
            shoulderStation,
            shoulderRatio,
          );

    // A wall edit can move either the orbital chamber or tragion.
    let frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame> = boneFrames;
    if (
      (!wallSame ||
      shoulderRatio !== 1) &&
      boneFrames.has("eye") &&
      boneFrames.has("head")
    ) {
      const personSkinPoint: (
        point: AutoMovieVector3Tuple,
      ) => AutoMovieVector3Tuple =
        skeletonSame || (trunkMap === humanPathRunsIdentity && placedTrunk === trunkPrior)
          ? prepareHumanWallPoint(trunkRefAxis, trunkScale, {
              type: "reference",
              origin: trunkRefFrame.origin,
              tangent: trunkRefTangent,
            })
          : prepareHumanWallPoint(trunkAxis, trunkScale, {
              type: "placed",
              distanceAtZero: trunkMap(0),
              preimage: (distance: number): number =>
                provider.trunkPreimage(trunkMap, distance),
            });
      frames =
        placeHumanHeadAttachments(boneFrames, eyeParams, personSkinPoint).frames;
    }
    return { axis: trunkAxis, scale: trunkScale, frames };
  }
  return { axis: trunkRefAxis, resolve };
}
