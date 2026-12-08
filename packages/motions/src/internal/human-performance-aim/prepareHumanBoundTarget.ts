import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareSite } from "./prepare-human-bound-target/prepareSite";

/**
 * The live frame a limb bound to a target follows, at any site the target
 * names: another person's region, the wearer's own region or a prop's point,
 * each as that entity's site, so a wrist tied to a chair's rail rides the
 * rail and one tied to a partner's wrist rides that wrist; a point or a
 * shadow target is the fixed place it was aimed at when the binding went on.
 */
export function prepareHumanBoundTarget(
  target: IAutoMovieMotionTarget,
): (place: IAutoMovieVector3) => IAutoMovieMotionFrameTarget {
  switch (target.kind) {
    case "person":
      // A point laid beside the region rides the same surface the aim reads:
      // a patch centred on the person target itself, which the aim resolves
      // with its tangent, live.
      if (target.tangent !== undefined)
        return (): IAutoMovieMotionFrameTarget => ({
          type: "surfacePatch",
          of: target,
          placement: { type: "offset", up: 0, out: 0 },
        });
      return prepareSite({
        type: "site",
        entity: target.subject,
        site: target.region,
      });
    case "self":
      return prepareSite({ type: "site", site: target.region });
    case "prop":
      return prepareSite({
        type: "site",
        entity: target.subject,
        site: target.point,
      });
    case "point":
    case "none":
      return (place: IAutoMovieVector3): IAutoMovieMotionFrameTarget => ({
        type: "world",
        transform: {
          position: place,
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      });
  }
}
