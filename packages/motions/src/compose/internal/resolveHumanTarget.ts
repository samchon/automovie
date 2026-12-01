import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionTarget,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_TARGET_TRUNK } from "./HUMAN_TARGET_TRUNK";
import { humanTargetFallback } from "./humanTargetFallback";

/*
 * A target resolved to a place.
 * Parameter context: The action's body and aim.
 * Parameter target: The target; absent for an action without one.
 * Parameter seconds: Film seconds the target is read at.
 * Parameter posture: The performer's posture then: a default place is ahead of it
 * and a self region is read on it.
 * Parameter place: The action's default place.
 * Returns: The place.
 * When a self region is on a limb, which a posture does not
 * place before its limbs are solved.
 */
export function resolveHumanTarget(
  context: Pick<IAutoMovieMotionHumanActionContext, "aim" | "body">,
  target: IAutoMovieMotionTarget | undefined,
  seconds: number,
  posture: IAutoMovieMotionHumanPosture,
  place: IAutoMovieMotionHumanTarget.IDefault,
  resolution?: IAutoMoviePoseResolution.ISource,
): IAutoMovieMotionHumanTarget.IPlace {
  if (target === undefined) return humanTargetFallback(context.body, posture, place);
  switch (target.kind) {
    case "none":
      return target.line === undefined && target.range === undefined
        ? humanTargetFallback(context.body, posture, place)
        : { ...context.aim(target, seconds), solid: false };
    case "self": {
      const bone: AutoMovieHumanoidBone =
        context.body.surfaces.regions[target.region].bone;
      if (!HUMAN_TARGET_TRUNK.has(bone))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "target",
          value: target.region,
          reason: `The region ${target.region} rides ${bone}, a limb bone a posture does not place; a self target is a region of the trunk or the head`,
          fix: "aim at a region of the trunk or the head",
        });
      return {
        ...HumanTrunk.region(
          context.body,
          posture,
          target.region,
          resolution,
        ),
        solid: true,
      };
    }
    case "point":
      return {
        ...context.aim(target, seconds),
        solid: target.normal !== undefined,
      };
    case "person":
    case "prop":
      return { ...context.aim(target, seconds), solid: true };
  }
}
