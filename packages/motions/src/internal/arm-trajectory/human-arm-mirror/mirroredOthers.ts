import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import type { IHumanArmBase } from "../kinematics/IHumanArmBase";
import type { MirroredOthersResult } from "./MirroredOthersResult";
import { framed as humanArmMirrorFramed } from "./framed";
import { pressed as humanArmMirrorPressed } from "./pressed";
import { reflected as humanArmMirrorReflected } from "./reflected";

/**
 * The others reflected, the rests among them as those same reflections, and
 * the external colliders reflected with their pressed bones on the other side.
 */
export function mirroredOthers(
  base: IHumanArmBase,
): Pick<IHumanArmBase, MirroredOthersResult> {
  const others: IAutoMovieMotionHumanColliders.IPlaced[] =
    base.others.map(humanArmMirrorReflected);
  return {
    others,
    ...(base.rests === undefined
      ? {}
      : {
          rests: base.rests.map(
            (
              placed: IAutoMovieMotionHumanColliders.IPlaced,
            ): IAutoMovieMotionHumanColliders.IPlaced =>
              others[base.others.indexOf(placed)] ?? humanArmMirrorReflected(placed),
          ),
        }),
    ...(base.externals === undefined
      ? {}
      : {
          externals: base.externals.map(
            (
              external: IAutoMovieMotionHumanColliders.IExternal,
            ): IAutoMovieMotionHumanColliders.IExternal =>
              humanArmMirrorPressed(humanArmMirrorFramed(external)),
          ),
        }),
  };
}
