import type {
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFitBalanceBaseThrough } from "./IHumanFitBalanceBaseThrough";
import type { IHumanFitBalanceReading } from "./IHumanFitBalanceReading";
import type { IHumanFitBalanceRider } from "./IHumanFitBalanceRider";
import type { IHumanFitFloorVector } from "./IHumanFitFloorVector";
import { direction } from "./prepare-human-fit-balance-at/direction";
import { preparePlaced } from "./prepare-human-fit-balance-at/preparePlaced";
import { prepareHumanFitBalanceDistance } from "./prepareHumanFitBalanceDistance";

/**
 * A half-plane's signed distance of a centre at another posture, its base's
 * corners carried by their bones there (`IReading.riders`): a side's line
 * through its two corners as they are placed, a cap across the segment as
 * placed, a point's axes through its corner. Without riders the base is the
 * reading's own, fixed.
 * Parameter reading: The balance read at the linearisation.
 * Parameter k: The half-plane.
 * Returns: The reader of the metres, positive inside, from the other posture's
 * resolved bones and its centre, world metres.
 */
export function prepareHumanFitBalanceAt(
  reading: IHumanFitBalanceReading,
  k: number,
): (bones: IAutoMovieResolvedBones, com: IAutoMovieVector3) => number {
  const n: IHumanFitFloorVector = reading.normals[k]!;
  const through: IHumanFitBalanceBaseThrough | undefined =
    reading.through?.[k];
  if (reading.riders === undefined || through === undefined) {
    const distance: (point: IAutoMovieVector3) => number =
      prepareHumanFitBalanceDistance(reading.anchors[k]!, n);
    return (_: IAutoMovieResolvedBones, com: IAutoMovieVector3): number =>
      distance(com);
  }
  const first: IHumanFitBalanceRider = reading.riders[through.p]!;
  const placedP: ReturnType<typeof preparePlaced> = preparePlaced(first);
  if (through.kind === "point")
    return (bones: IAutoMovieResolvedBones, com: IAutoMovieVector3): number => {
    const p: IAutoMovieVector3 = placedP(bones);
    return n.x * (com.x - p.x) + n.z * (com.z - p.z);
  };
  const second: IHumanFitBalanceRider = reading.riders[through.q]!;
  const placedQ: ReturnType<typeof preparePlaced> = preparePlaced(second);
  if (through.kind === "cap")
    return (bones: IAutoMovieResolvedBones, com: IAutoMovieVector3): number => {
    const p: IAutoMovieVector3 = placedP(bones);
    const t: IHumanFitFloorVector = direction(p, placedQ(bones));
    return t.x * (com.x - p.x) + t.z * (com.z - p.z);
  };

  // A side keeps the reading's inward orientation of its line.
  const was: IHumanFitFloorVector = direction(first.world, second.world);
  const sign: number = n.x * -was.z + n.z * was.x >= 0 ? 1 : -1;
  return (bones: IAutoMovieResolvedBones, com: IAutoMovieVector3): number => {
    const p: IAutoMovieVector3 = placedP(bones);
    const t: IHumanFitFloorVector = direction(p, placedQ(bones));
    return sign * (-t.z * (com.x - p.x) + t.x * (com.z - p.z));
  };
}
