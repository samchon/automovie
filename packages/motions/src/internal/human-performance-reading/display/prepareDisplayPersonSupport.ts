import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { unavailable } from "../unavailable";
import type { IPersonDemand } from "./IPersonDemand";
import type { ISupportSample } from "./ISupportSample";
import { prepareDisplaySurface } from "./prepareDisplaySurface";

/** Read the region or material point of a supporting performer from demanded bones. */
export function prepareDisplayPersonSupport(
  owner: IPersonDemand,
  support: IAutoMovieMotionHumanContactWindow.ISupport & { kind: "person" },
): (bones: IAutoMovieResolvedBones) => ISupportSample {
  if (support.region !== undefined) {
    const surface = prepareDisplaySurface(
      owner,
      owner.person.performer.body.surfaces.regions[support.region],
    );
    return (bones) => ({ point: surface(bones) });
  }
  const index: number = AutoMovieEngineBoneIndex[support.bone];
  if (owner.person.performer.body.rest[index] === undefined)
    return (): ISupportSample => ({
      point: unavailable("unsupportedGeometry"),
    });
  owner.world.push(support.bone);
  return (bones): ISupportSample => {
    const bone: IAutoMovieResolvedBone | undefined = bones[index];
    return bone === undefined
      ? { point: unavailable("unsupportedGeometry") }
      : {
          frame: { position: bone.worldPosition, rotation: bone.worldRotation },
          point: unavailable("unresolvedAnchor"),
        };
  };
}
