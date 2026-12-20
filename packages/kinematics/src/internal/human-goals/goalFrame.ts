import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { resolveAgainst } from "../human-against/resolveAgainst";
import { resolveFrame } from "../human-action/resolveFrame";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";

export function goalFrame(
  context: IGoalContext,
  target: Target,
  instant: Reader.IInstant,
  owner: Reader.ISubject,
): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
  const { rigs, props, actors, base, driven } = context;
  return resolveFrame(owner, target, (id, name) => {
    let frame: Frame | undefined;
    if (actors.has(id)) {
      const actor = owner.id === id ? owner : base(id, instant);
      if (name === undefined) frame = actor?.root;
      else {
        const rig = rigs.get(id);
        const bone = rig?.sites.get(name)?.bone ?? name;
        const t = instant.filmSecond;
        const left = instant.side === "left" || (instant.side === undefined && t === context.terminal);
        if (driven.get(id)?.get(bone)?.some(({ start, end }) => start === end ? t === start :
          left ? start < t && t <= end : start <= t && t < end))
          return motionFailure("motion.goal", "service", bone, "an independent carrier",
            "A fitted limb cannot read its own result or another unsettled goal.", [id, name]);
        const local = rig && actor?.bones && rigSite(rig, actor.bones, name);
        if (local && actor) frame = Rigid.prepareCompose(actor.root)(local);
        else if (!rig?.human) {
          const projected = actor?.frames.find((item) =>
            (item.type === "site" || item.type === "joint") && item.path.length === 1 && item.path[0] === name);
          if (projected) frame = { position: projected.world.translation, rotation: projected.world.rotation };
        }
      }
    } else {
      const prop = context.declarations.get(id);
      if (prop?.fixed && !props.drives?.has(id)) {
        const site = name === undefined ? undefined : props.sites.get(id)?.get(name);
        frame = name === undefined ? prop.frame : site && Rigid.prepareCompose(prop.frame)(site);
      } else if (prop) frame = props.carrier?.(id, name, instant);
    }
    return frame ? { success: true, value: frame } : motionFailure("motion.goal", "reference",
      name ?? id, "a placed carrier with the requested frame", "The goal frame is unavailable.", [id]);
  }, rigs, props, (source) => resolveAgainst(context, source, instant, owner, context.locators ?? []));
}
