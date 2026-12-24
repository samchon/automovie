import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";

// AHA 2020 pediatric BLS (Topjian et al., Circulation 142:S469): chest wall
// yield limit as a share of anteroposterior chest depth.
const DEFAULT_COMPRESS_LIMIT: number = 1 / 3;
const ANTERIOR = { x: 0, y: 0, z: 1 } as const;

/**
 * Bind chest-wall compression responses to a live pressing contact without
 * moving the underlying skeleton.
 */
export function prepareBearingCompress(
  actions: readonly IHumanAction[],
  context: IGoalContext,
  previous: ReadonlyMap<string, ApplyGoals>,
  consumed: Set<IHumanAction.Part>,
): IAutoMovieResult<ReadonlyMap<string, ApplyGoals>, IAutoMovieCompilerFinding, null> {
  const result = new Map(previous);
  for (const { row, parts } of actions) {
    const times = new Map(
      row.instants.map((instant) => [instant.name, instant.filmSecond]),
    );
    for (const part of parts) {
      if (part.type !== "bearingCompress") continue;
      context.visit?.(row);
      const { depth, by, site } = part.props;
      if (depth <= 0)
        return motionFailure("motion.bearingCompress", "parameter", depth,
          "a positive compression depth in metres",
          `The chest cannot yield ${depth} m.`, ["depth"]);
      const rig = context.rigs.get(row.performer);
      if (!rig?.human)
        return motionFailure("motion.bearingCompress", "reference", row.performer,
          "a measured human rig", "Chest compression requires a human rig.", ["site"]);
      const override = row.defaults.find(
        (entry) => entry.key === "compress.limit",
      );
      const limit: number = override && typeof override.value === "number"
        ? override.value
        : DEFAULT_COMPRESS_LIMIT;
      const chestDepth: number | undefined = rig.measures?.get("chestDepth");
      if (chestDepth !== undefined && depth > limit * chestDepth)
        return motionFailure("motion.bearingCompress", "reach", depth,
          "a depth within the chest's yield",
          `The chest yields at most ${(limit * chestDepth).toFixed(3)} m.`, ["depth"]);
      const start: number | undefined = times.get(part.props.start);
      const end: number | undefined = times.get(part.props.end);
      if (start === undefined || end === undefined || start >= end)
        return motionFailure("motion.bearingCompress", "timing", row.action,
          "ordered compression window instants",
          "The compression window requires ordered start and end instants.", ["start"]);
      if (
        site.type !== "site" ||
        (site.entity !== undefined &&
        site.entity !== row.performer)
      )
        return motionFailure("motion.bearingCompress", "parameter", row.action,
          "a site on the supported performer",
          "Chest compression must name a site on the supported body.", ["site"]);
      const siteName: string = site.site;
      const siteEntry = rig.sites.get(siteName);
      if (!siteEntry)
        return motionFailure("motion.bearingCompress", "reference", siteName,
          "a measured surface site on the performer",
          `The site "${siteName}" is unavailable on ${row.performer}.`, ["site"]);
      const boneIndex = Index[siteEntry.bone];
      if (!readTarget(context, row.performer, by, { filmSecond: start }))
        return motionFailure("motion.bearingCompress", "participant", row.action,
          "a live pressing contact",
          "The pressing target could not be resolved at the start of compression.", ["by"]);

      const prior = result.get(row.performer);
      const performer: string = row.performer;
      const actionName: string = row.action;
      result.set(performer, (instant, actor) => {
        const base = prior ? prior(instant, actor) : { success: true as const, value: actor };
        if (!base.success) return base;
        const current = base.value;
        const time: number = instant.filmSecond;
        const left: boolean = instant.side === "left" ||
          (instant.side === undefined && time === context.terminal);
        if (
          time < start || time > end || (time === start && left) || (time === end && !left)
        )
          return base;
        if (!current.bones || !current.motion) return base;
        const bone = current.bones[boneIndex];
        const local = rigSite(rig, current.bones, siteName);
        if (!bone || !local) return base;
        const press = readTarget(context, performer, by, instant);
        if (!press) {
          const failure = motionFailure("motion.bearingCompress", "participant", actionName,
            "a live pressing contact",
            "The pressing target is unavailable during the compression window.", ["by"]);
          return { success: false, value: current, errors: failure.errors };
        }
        const worldPos = V.add(current.root.position, Q.rotateVector(current.root.rotation, local.position));
        const boneWorldRot = Q.normalize(Q.multiply(current.root.rotation, bone.worldRotation));
        const outward = Q.rotateVector(boneWorldRot, ANTERIOR);
        const inward = V.scale(outward, -1);
        const pressed: number = Math.min(
          depth,
          Math.max(0, V.dot(V.subtract(press.position, worldPos), inward)),
        );
        return {
          success: true,
          value: {
            ...current,
            motion: {
              ...current.motion,
              pose: { ...current.motion.pose, compression: pressed },
            },
          },
        };
      });
      consumed.add(part);
    }
  }
  return { success: true, value: result };
}

function readTarget(
  context: IGoalContext,
  owner: string,
  target: IAutoMovieMotionFrameTarget,
  instant: Reader.IInstant,
): Frame | undefined {
  const carrier = context.props.carrier;
  if (target.type === "world") return target.transform;
  if (!carrier) return undefined;
  if (target.type === "root")
    return carrier(target.entity ?? owner, undefined, instant);
  if (target.type === "site")
    return carrier(target.entity ?? owner, target.site, instant);
  if (target.type === "link")
    return carrier(target.entity ?? owner, target.link, instant);
  return undefined;
}
