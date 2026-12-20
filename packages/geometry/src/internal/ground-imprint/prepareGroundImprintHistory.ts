import type {
  IAutoMovieMotionGround,
  IAutoMovieVector3,
  IAutoMovieWorldGroundSample,
} from "@automovie/interface";

import type { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";
import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";
import type { IGroundImprintStamp } from "./IGroundImprintStamp";
import type { IGroundImprintStampTree } from "./IGroundImprintStampTree";
import { findGroundImprintStamp } from "./findGroundImprintStamp";
import { prepareGroundImprintIndex } from "./prepareGroundImprintIndex";

/** Prepare one spatial history and bind its time cutoff on demand. */
export function prepareGroundImprintHistory(
  ground: IAutoMovieMotionGround,
  stamps: readonly IGroundImprintStamp[],
): AutoMovieGeometryGroundImprint.IPrepared["at"] {
  const baseHeight: IAutoMovieMotionGround["height"] =
    ground.height.bind(ground);
  const baseNormal: IAutoMovieMotionGround["normal"] =
    ground.normal?.bind(ground);
  const baseSample: IAutoMovieMotionGround["sample"] =
    ground.sample?.bind(ground);
  const friction: IAutoMovieMotionGround["friction"] =
    ground.friction?.bind(ground);
  const tree: IGroundImprintStampTree = prepareGroundImprintIndex(stamps);
  const countAt: (t: number) => number = prepareFirstAfter(
    stamps.length,
    (index: number): number => stamps[index]!.time,
  );
  return (t: number): IAutoMovieMotionGround => {
    const count: number = countAt(t);
    if (count === 0) return ground;
    const stampAt = (x: number, z: number): IGroundImprintStamp | undefined => {
      const index: number = findGroundImprintStamp(tree, stamps, x, z, count);
      return index === count ? undefined : stamps[index]!;
    };
    return {
      height: (x: number, z: number): number =>
        baseHeight(x, z) - (stampAt(x, z)?.read(x, z) ?? 0),
      normal: (x: number, z: number): IAutoMovieVector3 | null =>
        stampAt(x, z) === undefined ? (baseNormal?.(x, z) ?? null) : null,
      ...(friction === undefined ? {} : { friction }),
      sample: (x: number, z: number): IAutoMovieWorldGroundSample => {
        const stamp: IGroundImprintStamp | undefined = stampAt(x, z);
        if (stamp !== undefined)
          return {
            height:
              (baseSample?.(x, z).height ?? baseHeight(x, z)) -
              stamp.read(x, z),
            normal: null,
          };
        return (
          baseSample?.(x, z) ?? {
            height: baseHeight(x, z),
            normal: baseNormal?.(x, z) ?? null,
          }
        );
      },
    };
  };
}
