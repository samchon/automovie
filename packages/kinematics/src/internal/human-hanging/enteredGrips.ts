import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMovieResolvedBones,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieMotionFrameTarget as Target,
} from "@automovie/interface";

import { resolveFrame } from "../human-action/resolveFrame";
import type { IAerialInput } from "../human-aerial/IAerialInput";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import { gripRotation } from "./gripRotation";

export function enteredGrips(
  row: Reader.IAction,
  rig: IRig,
  root: Frame,
  joints: readonly IAutoMovieJointPose[],
  prior: readonly Reader.IContact[],
  end: number,
  station?: IAerialInput["station"],
  windows?: readonly Base.ISupportContact<string>[],
): Result<IHang, Finding, null> {
  const { performer, action, interval: { start } } = row;
  const fail = (kind: string, reason: string, part: string = action) =>
    motionFailure(
      "motion.hanging",
      kind,
      part,
      "two entered grips on fixed supports",
      reason,
      ["props", "contacts"],
    );
  if (row.entryBase !== "hanging" || row.overlay !== null)
    return fail("base", "The body must already be hanging at entry.");
  if (!rig.skeleton || !rig.resolve)
    return fail("reference", "The entered posture needs a measured skeleton.");
  const entered: Reader.IContact[] = prior.filter((c) => c.performer === performer &&
    c.start < start && start <= c.end && c.kind !== "strike");
  if (
    entered.length !== 2 ||
    entered.some((c) => c.kind !== "grip" || c.end !== start)
  )
    return fail("support", "Only the preceding pair of grips may bear at the handoff.");
  // A retained grip with no load bears no weight. Only the initial acquisition
  // can distribute the body's weight between newly declared supports.
  if (!entered.some((c) => (c.load ?? 0) > 0) ||
      entered.some((c) => c.load !== undefined && !(0 <= c.load && c.load <= 1)))
    return fail("support", "The entered grips must already bear the hanging body.");
  const bones: IAutoMovieResolvedBones = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: [...joints],
  });
  // Drake a09e1934 math/rigid_transform.h:809-817 and math/test/rigid_transform_test.cc:449-489.
  // A hand's fitted offset on a shared bar is part of the entered pose.
  // The centre of the bar alone cannot recover either hand's position.
  const world = Rigid.prepareCompose(root);
  const contacts: Reader.IContact[] = [];
  let first: Frame | undefined;
  for (const side of ["left", "right"] as const) {
    const part = `${side}Hand` as const;
    const held: Reader.IContact | undefined = entered.find(
      (c) => c.part === part,
    );
    if (!held) return fail("support", "Missing the incoming grip.", part);
    const name: string = side === "left" ? "gripLeft" : "gripRight";
    const local: Frame | undefined = rigSite(rig, bones, name);
    if (!local || rig.sites.get(name)?.bone !== part)
      return fail("reference", "Missing the hand's measured grip socket.", part);
    const actual: Frame = world(local);
    const { support } = held;
    if (support.kind === "person" || (support.kind === "prop" &&
        (support.carries !== false ||
          support.materialParticle !== undefined ||
          support.followDisplayedHand)))
      return fail("service", "A carried or moving support needs a coupled solve.", part);
    const other = contacts[0]?.support;
    const fixed: Frame | undefined = support.kind === "ground" ? support.frame :
      other?.kind === "prop" && other.subject === support.subject && other.point === support.point
        ? first : station?.(support.subject, support.point);
    if (!fixed)
      return fail("reference", "The bearing frame is unavailable or moving.", part);
    first ??= fixed;
    if (!(V.length(actual.position) <= Number.MAX_VALUE) ||
        (held.material &&
          !(V.distance(actual.position, Rigid.preparePoint(fixed)(held.material.point)) <=
          Tolerance.FILM_SITE)))
      return fail("support", "The entered hand misses the retained contact point.", part);
    const window = windows?.find(
      (c) => c.effector.type === "hand" && c.effector.side === side,
    );
    if (windows && !window)
      return fail("support", "Each hand needs its own grip.", part);
    const target = window?.target;
    let goal: Frame | undefined = support.kind === "ground" ? fixed : undefined;
    if (target) {
      if ("kind" in target || target.type === "seat")
        return fail("service", "A held grip needs a material frame.", part);
      let source: Target = target;
      while (source.type === "offset" || source.type === "proportional")
        source = source.of;
      if (support.kind === "prop" ? (source.type !== "site" && source.type !== "root") ||
          source.entity !== support.subject || (source.type === "site" ? source.site : undefined) !== support.point
        : source.type !== "world")
        return fail("support", "A hold cannot transfer the hand to a different support.", part);
      const resolved = resolveFrame({ id: performer, root, bones, frames: [] }, target, (
        id,
        site,
      ) => {
        const frame: Frame | undefined = support.kind === "prop" && id === support.subject && site === support.point
          ? fixed : station?.(id, site);
        return frame ? { success: true, value: frame } : fail("reference", "Missing fixed target.", id);
      }, new Map([[performer, rig]]));
      if (!resolved.success) return resolved;
      goal = resolved.value;
    }
    if (goal && !(V.distance(actual.position, goal.position) <= Tolerance.FILM_SITE &&
        Q.angle(actual.rotation, gripRotation(goal)) <= Tolerance.FILM_SITE_ATTITUDE * Q.DEG2RAD))
      return fail("support", "The entered grip centre or orientation misses the requested frame.", part);
    contacts.push({ ...held, action, start, end });
  }
  return {
    success: true,
    value: { bones, contacts: start < end ? contacts : [] },
  };
}

interface IHang {
  readonly bones: IAutoMovieResolvedBones;
  readonly contacts: Reader.IContact[];
}
