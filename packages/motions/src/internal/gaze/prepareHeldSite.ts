import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPosture, IAutoMovieRigidTransform, IAutoMovieMotionHumanEffectorHeld, IAutoMovieMotionHumanPropReader } from "@automovie/interface";
import type { IHumanChainPrepared } from "../limb-chain-placement/IHumanChainPrepared";
import { prepareHumanChainPlace } from "../body-kinematics/prepareHumanChainPlace";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanFrameReader } from "../reference-frames/IHumanFrameReader";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { relative } from "./relative";
import { compose } from "./compose";

/**
 * A held prop's site (its origin when none is named) in the carrying hand's
 * frame at a second: the prop's grip on the hand (`AutoMovieMotionHumanFrame`'s
 * held frame) composed with the site's frame in the prop's.
 */
export function prepareHeldSite(
  context: IAutoMovieMotionHumanActionContext,
  chain: IHumanChainPrepared,
  effector: IAutoMovieMotionHumanEffectorHeld,
  posture: IAutoMovieMotionHumanPosture,
): (t: number) => IAutoMovieRigidTransform {
  const hand: IAutoMovieRigidTransform = prepareHumanChainPlace(
    context.body,
    chain,
  )(posture).frames.at(-1)!;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(effector.prop);
  const siteAt: ((t: number) => IAutoMovieRigidTransform) | undefined =
    effector.site === undefined
      ? undefined
      : reader.prepareSite?.(effector.site);
  const prop: IHumanFrameReader = prepareHumanFrame(context, {
    type: "held",
    prop: effector.prop,
  })((): IAutoMovieMotionHumanPosture => posture);
  return (t: number): IAutoMovieRigidTransform => {
    const film: number = context.offset + t;
    const held: IAutoMovieRigidTransform = prop.at(t);
    if (effector.site === undefined) return relative(hand, held);
    const site: IAutoMovieRigidTransform | undefined = siteAt?.(film);
    if (site === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "effector.site",
        value: effector.site,
        reason: `${effector.prop} has no site ${effector.site}`,
        fix: "name a site the prop has, or aim its origin",
      });
    return relative(hand, compose(held, relative(reader.frame(film), site)));
  };
}
