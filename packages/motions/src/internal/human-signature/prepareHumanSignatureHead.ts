import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSignature,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanSignatureBones } from "./prepareHumanSignatureBones";

/**
 * The head's pitch: how far its forward axis points below the horizon,
 * degrees.
 */
export function prepareHumanSignatureHead(
  reader: IAutoMovieMotionHumanSignature.IBones,
): (t: number) => number {
  const bones: (t: number) => IAutoMovieResolvedBones = prepareHumanSignatureBones(
    reader,
  );
  return (t: number): number => {
    const b: IAutoMovieResolvedBone | undefined =
      bones(t)[AutoMovieEngineBoneIndex.head];
    if (b === undefined) throw new Error("No head");
    const f: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      b.worldRotation,
      {
        x: 0,
        y: 0,
        z: 1,
      },
    );
    return (Math.asin(Math.max(-1, Math.min(1, -f.y))) * 180) / Math.PI;
  };
}
