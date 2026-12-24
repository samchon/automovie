import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionFrameTarget as Target,
} from "@automovie/interface";

import type { IGoalContext } from "../human-goals/IGoalContext";
import { goalFrame } from "../human-goals/goalFrame";
import { motionFailure } from "../motion/motionFailure";

export function wearFrame(
  context: IGoalContext,
  owner: Reader.ISubject,
  instant: Reader.IInstant,
  target: Target,
  previous: Reader.ICustody,
): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
  if (target.type === "offset") {
    const origin = wearFrame(context, owner, instant, target.of, previous);
    if (!origin.success) return origin;
    return goalFrame(
      context,
      { ...target, of: { type: "world", transform: origin.value } },
      instant,
      owner,
    );
  }
  if (target.type === "worn") {
    if (
      target.prop !== previous.prop ||
      previous.site === "gripLeft" ||
      previous.site === "gripRight"
    )
      return motionFailure("motion.dressing", "reference", target.prop,
        "the original worn attachment", "The requested seat does not identify the lifted prop.");
    const anchor = goalFrame(
      context,
      { type: "link", link: previous.site, entity: previous.carrier },
      instant,
      owner,
    );
    if (!anchor.success) return anchor;
    const pose: Frame = Rigid.prepareCompose(anchor.value)(previous.frame);
    if (target.site === undefined) return { success: true, value: pose };
    const local = context.props.sites.get(target.prop)?.get(target.site);
    if (!local) return motionFailure("motion.dressing", "reference", target.site,
      "a measured socket", "The original attachment has no such site.");
    return { success: true, value: Rigid.prepareCompose(pose)(local) };
  }
  if (target.type !== "segment")
    return goalFrame(context, target, instant, owner);
  const { link, share, face } = target;
  const entity: string = target.entity ?? owner.id;
  if (!face && share >= 0 && share <= 1) {
    // Valid share along segment axis.
  } else return motionFailure("motion.dressing", "service", link, "a point along the segment axis",
    "A surface placement requires the posed collider and its face.");
  const rig = context.rigs.get(entity);
  const children = rig &&
    [...rig.parents].filter(([, parent]) => parent === link);
  if (children?.length !== 1 || !Object.hasOwn(Index, link))
    return motionFailure("motion.dressing", "reference", link, "one measured child joint",
      "The attachment segment has no unambiguous endpoint.");
  const start = goalFrame(
    context,
    { type: "link", entity, link },
    instant,
    owner,
  );
  if (!start.success) return start;
  const end = goalFrame(
    context,
    { type: "link", entity, link: children[0]![0] },
    instant,
    owner,
  );
  if (!end.success) return end;
  return {
    success: true,
    value: {
      position: V.prepareLerp(start.value.position, end.value.position)(share),
      rotation: start.value.rotation,
    },
  };
}
