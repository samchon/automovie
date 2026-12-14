import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IPhalanx as IHumanClaspClearancePhalanx } from "./IPhalanx";
import type { ISegment } from "./ISegment";

/**
 * Place every phalanx capsule of the power-grip digits from a candidate's
 * frames, in closing order.
 */
export function preparePlacedDigits(
  chains: readonly IAutoMovieCurlChainUntilContact.IChain[],
): (bones: IAutoMovieResolvedBones) => readonly IHumanClaspClearancePhalanx[] {
  // Each phalanx's bone, the bone it points at (none for a digit's last,
  // which points along its tip), the tip and the radius.
  const segments: ISegment[] = chains.flatMap(
    (chain: IAutoMovieCurlChainUntilContact.IChain): ISegment[] =>
      chain.bones.map(
        (bone: AutoMovieHumanoidBone, index: number): ISegment => {
          const next: AutoMovieHumanoidBone | undefined =
            chain.bones[index + 1];
          return {
            from: AutoMovieCoreBoneIndex[bone],
            next: next === undefined ? undefined : AutoMovieCoreBoneIndex[next],
            tip: chain.tip,
            radius: chain.radii[index]!,
          };
        },
      ),
  );
  return (
    bones: IAutoMovieResolvedBones,
  ): readonly IHumanClaspClearancePhalanx[] =>
    segments.map((segment: ISegment): IHumanClaspClearancePhalanx => {
      const from: IAutoMovieResolvedBone = bones[segment.from]!;
      return {
        from: from.worldPosition,
        to:
          segment.next === undefined
            ? AutoMovieCoreVector3.add(
                from.worldPosition,
                AutoMovieCoreQuaternion.rotateVector(
                  from.worldRotation,
                  segment.tip,
                ),
              )
            : bones[segment.next]!.worldPosition,
        radius: segment.radius,
      };
    });
}
