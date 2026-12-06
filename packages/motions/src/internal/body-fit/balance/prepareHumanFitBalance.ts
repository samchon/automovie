import type { IHumanFitFloorVector } from "./IHumanFitFloorVector";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFitBalanceBase } from "./HumanFitBalanceBase";
import type { IHumanFitBalanceBaseCorner } from "./IHumanFitBalanceBaseCorner";
import type { IHumanFitBalanceReading } from "./IHumanFitBalanceReading";
import type { IHumanFitBalanceRider } from "./IHumanFitBalanceRider";
import { prepareHumanFitBalanceCentre } from "./prepareHumanFitBalanceCentre";
import { prepareHumanFitBalanceDistance } from "./prepareHumanFitBalanceDistance";
import { prepareReadHumanFoot } from "../../foot-support/prepareReadHumanFoot";

/**
 * The balance of a posed body.
 * Parameter body: The body.
 * Returns: The reader, at its resolved bones, the points that bear, world
 * metres, whose convex hull on the floor is the base (the feet's bearing
 * outline, `prepareReadHumanFoot`, when absent), an already computed centre for
 * this unchanged body and bones, borrowed without mutation (computed here when
 * absent) and the bone each of the points rides, in their order (the base's
 * corners then move with the posture, `IReading.riders`; absent, the base is
 * read as fixed in the world), of the balance.
 */
export function prepareHumanFitBalance(
  body: IAutoMovieMotionHumanBody,
): (
  bones: IAutoMovieResolvedBones,
  points?: readonly IAutoMovieVector3[],
  com?: IAutoMovieVector3,
  owners?: readonly AutoMovieHumanoidBone[],
) => IHumanFitBalanceReading {
  const foot: ReturnType<typeof prepareReadHumanFoot> =
    prepareReadHumanFoot(body);
  const centre: ReturnType<typeof prepareHumanFitBalanceCentre> =
    prepareHumanFitBalanceCentre(body);
  return (
    bones: IAutoMovieResolvedBones,
    points: readonly IAutoMovieVector3[] = foot(bones).base(),
    com: IAutoMovieVector3 = centre(bones),
    owners?: readonly AutoMovieHumanoidBone[],
  ): IHumanFitBalanceReading => {
  // Each corner of the hull keeps the index of the bearing point it
  // projects, so it is known as the point that rides its bone.
    const planes: ReturnType<typeof HumanFitBalanceBase> =
    HumanFitBalanceBase(points);
    const corners: IHumanFitBalanceBaseCorner[] = planes.corners;
    return {
    com,
    anchors: planes.anchors,
    normals: planes.normals,
    inside: planes.anchors.map((_: IHumanFitFloorVector, k: number): number =>
      prepareHumanFitBalanceDistance(planes.anchors[k]!, planes.normals[k]!)(
        com,
      ),
    ),
    ...(owners === undefined
      ? {}
      : {
          riders: corners.map(
            (c: IHumanFitBalanceBaseCorner): IHumanFitBalanceRider => {
              const b: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[owners[c.i]!]]!;
              const world: IAutoMovieVector3 = points[c.i]!;
              return {
                bone: owners[c.i]!,
                local: AutoMovieEngineQuaternion.rotateVector(
                  AutoMovieEngineQuaternion.inverse(b.worldRotation),
                  AutoMovieEngineVector3.subtract(world, b.worldPosition),
                ),
                world,
              };
            },
          ),
          through: planes.through,
        }),
  };
  };
}
