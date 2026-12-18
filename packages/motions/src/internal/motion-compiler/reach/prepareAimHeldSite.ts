import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHumanFrame } from "../../reference-frames/prepareHumanFrame";

/**
 * Read a held prop's site, or its origin, in the carrying hand's frame.
 *
 * The site rides the hand at one offset for the whole aim, as ozz-animation's
 * `sample_attach.cc` carries an attached object by a joint and an offset.
 *
 * @param context The performer that holds the prop.
 * @param effector The prop and its site.
 * @param hand The carrying hand's world frame on the posture.
 * @param posture The posture the hand was read on.
 * @param time The action second.
 * @param path The effector's address, for the findings.
 */
export function prepareAimHeldSite(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffectorHeld,
  hand: IAutoMovieRigidTransform,
  posture: IAutoMovieMotionHumanPosture,
  time: number,
  path: string,
): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
  type ISite = IAutoMovieResult<
    IAutoMovieRigidTransform,
    IAutoMovieMotionError,
    null
  >;
  const inHand: (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.prepareRelative(hand);
  const held: ISite = prepareHumanFrame(context, {
    type: "held",
    prop: effector.prop,
  })((): IAutoMovieMotionHumanPosture => posture).at(time);
  if (!held.success) return held;
  if (effector.site === undefined)
    return { ...held, value: inHand(held.value) };
  const film: number = context.offset + time;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(effector.prop);
  const site: IAutoMovieResult<
    IAutoMovieRigidTransform,
    IAutoMovieMotionError,
    IAutoMovieRigidTransform | null
  > | undefined = reader.prepareSite?.(effector.site)(film);
  if (site === undefined)
    return withContactWarnings(refuseHumanMotion({
      kind: "affordance",
      performer: context.subject,
      axis: `${path}.site`,
      value: effector.site,
      reason: `${effector.prop} has no site ${effector.site}`,
      fix: "name a site the prop has, or aim its origin",
    }, film), held);
  if (!site.success) return withContactWarnings({ ...site, value: null }, held);
  return withContactWarnings({
    ...site,
    value: inHand(
      AutoMovieCoreRigidTransform.prepareCompose(held.value)(
        AutoMovieCoreRigidTransform.prepareRelative(reader.frame(film))(
          site.value,
        ),
      ),
    ),
  }, held);
}
