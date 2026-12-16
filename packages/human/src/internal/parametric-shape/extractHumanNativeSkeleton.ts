import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1NativeLaw,
} from "@automovie/interface";

import { measureHumanShoulderReach } from "../native-body/native-scaling/measureHumanShoulderReach";
import type { IHumanNativeSkeletonReference } from "./IHumanNativeSkeletonReference";
import type { IHumanNativeShapeProvider } from "./IHumanNativeShapeProvider";
import type { IHumanNativeSkeletonRest } from "./IHumanNativeSkeletonRest";

import { prepareHumanNativeWall } from "./prepareHumanNativeWall";

/** Extract bone frames. Supply a reference to include wall-driven eye and ear placement. */
export function extractHumanNativeSkeleton(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
  reference: IHumanNativeSkeletonReference | undefined,
  provider: IHumanNativeShapeProvider,
): IHumanNativeSkeletonRest {
  const rest: ReturnType<IHumanNativeShapeProvider["extractSkeleton"]> =
    provider.extractSkeleton(fields);
  const { chain, frames: boneFrames }: IHumanNativeSkeletonRest = rest;
  if (
    reference === undefined ||
    !boneFrames.has("eye") ||
    !boneFrames.has("head")
  ) {
    return { chain, frames: boneFrames };
  }

  const sites: typeof provider.calibration.wall =
    reference.wallSites ?? provider.calibration.wall;
  const wallSame: boolean = sites.every(([name]): boolean =>
    fields.wall[name].depth === reference.zero.wall[name].depth &&
    fields.wall[name].breadth === reference.zero.wall[name].breadth,
  );
  const shoulderRatio: number = measureHumanShoulderReach(boneFrames) /
    measureHumanShoulderReach(reference.original.frames);
  if (wallSame && shoulderRatio === 1) return { chain, frames: boneFrames };
  const trunkPrior: IAutoMovieHumanConicLoft.IFamily = reference.original.body.trunk;
  const placedTrunk: IAutoMovieHumanConicLoft.IFamily =
    reference.reposeTrunk !== undefined
      ? reference.reposeTrunk(trunkPrior, boneFrames, fields, chain)
      : provider.reposeFamily(trunkPrior, rest, fields);
  const wall: ReturnType<typeof prepareHumanNativeWall> =
    prepareHumanNativeWall(reference, provider, sites);
  return {
    chain,
    frames: wall.resolve(fields, boneFrames, placedTrunk, false, wallSame, shoulderRatio).frames,
  };
}
