import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanVault, IAutoMovieMotionHumanHandspring, IAutoMovieVector3, IAutoMovieQuaternion, IAutoMovieAffordance } from "@automovie/interface";
import { readWorkoutPropSupport } from "../../workout-planning/prop-support/readWorkoutPropSupport";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import type { SurfaceOfAxis } from "./SurfaceOfAxis";

/**
 * Resolve a named prop top and check contact points in its local footprint.
 */
export function surfaceOf(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanVault.IParams>,
  prop: string,
  axis: SurfaceOfAxis,
): IAutoMovieMotionHumanHandspring.ISurface {
  const surface: ReturnType<typeof readWorkoutPropSupport> =
    readWorkoutPropSupport(context, {
      prop,
      affordance: "surface",
    });
  const top: IAutoMovieVector3 = surface.point;
  const rotation: IAutoMovieQuaternion = surface.frame.rotation;
  const declared: IAutoMovieAffordance = surface.affordance;
  const inverse: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(rotation);
  const width: number = declared.width ?? Infinity;
  const depth: number = declared.depth ?? Infinity;
  return {
    height: top.y,
    support: { kind: "prop", subject: prop },
    within: (point: IAutoMovieVector3): void => {
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(point, top),
      );
      if (Math.abs(local.x) > width / 2 || Math.abs(local.z) > depth / 2)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis,
          value: prop,
          reason: `the ${axis === "on" ? "hands" : "landing foot"} reach ${local.x.toFixed(2)} m across and ${local.z.toFixed(2)} m along ${prop}'s top from its middle, off its ${width.toFixed(2)} by ${depth.toFixed(2)} m`,
          fix: `place ${prop} where the performer reaches it, or adjust the performer's entry`,
        });
    },
  };
}
