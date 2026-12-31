import type { IAutoMovieMesh, IAutoMovieResolvedBone } from "@automovie/interface";

import type { IJointTransform } from "./IJointTransform";
import { prepareJointTransforms } from "./prepareJointTransforms";

/**
 * Share one set of joint transforms within a single pose evaluation.
 * The owner starts every request explicitly, even for a reused bone array.
 * A separated contact or an inactive fold need never ask for the transforms.
 */
export function prepareSkinPose(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
): ISkinPose {
  let prepare: ReturnType<typeof prepareJointTransforms> | undefined;
  let placed: readonly IJointTransform[] | undefined;
  return {
    begin(): void {
      placed = undefined;
    },
    read(posed): readonly IJointTransform[] {
      prepare ??= prepareJointTransforms(mesh.skin!.joints, rest);
      placed ??= prepare(posed);
      return placed;
    },
  };
}

interface ISkinPose {
  begin(): void;
  readonly read: ReturnType<typeof prepareJointTransforms>;
}
