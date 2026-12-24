import type { IAutoMovieJointCoupling, IAutoMovieRigCoupling } from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { rigFinding } from "./rigFinding";

/**
 * Make the couplings that a model states between its joints.
 *
 * A follower at a fixed ratio `r` keeps `follower − r · leader` at one value, and at a
 * ratio of 0 it alone keeps it. A measured one follows by its table. A joint that another one has to free is latched.
 *
 * A sum holds in both directions. For places that is what a ratio says. That the
 * follower cannot drive the leader is a statement about forces, which no coupling
 * carries.
 *
 * A joint that is held at 0 counts like any other, so its law keeps the other one at a
 * single value. A coupling that a rig cannot hold is left out with an error, and its joints
 * move freely.
 *
 * @reference MuJoCo da8449a12f, joint equality with a linear polynomial.
 */
export function modelCouplings(
  source: Pick<IModelSource, "affordances" | "entity">,
  tree: IModelTree,
  report: IRigFinding[],
): readonly IAutoMovieRigCoupling[] {
  const moving: ReadonlySet<string> = new Set(
    tree.joints
      .filter((joint) => joint.motion.type === "axes" && joint.motion.axes.length === 1)
      .map((joint) => joint.id),
  );
  const couplings: IAutoMovieRigCoupling[] = [];
  if (source.entity === null)
    for (const { id, follows } of source.affordances) {
      if (follows?.type === "ratio") join(id, { type: "ratio", leader: follows.id, ratio: follows.ratio });
      if (follows?.type === "table") join(id, { type: "table", leader: follows.id, points: follows.table });
    }
  for (const { bone, joint } of source.entity?.rig.bones ?? []) {
    if (joint.type === "fixed" || joint.type === "spherical") continue;
    if (joint.coupling !== undefined) join(bone, joint.coupling);
    if (joint.interlock !== undefined && single(bone, joint.interlock.by))
      couplings.push({
        type: "latch",
        id: `${bone}#latch`,
        locked: { of: bone },
        by: { of: joint.interlock.by },
        free: { least: joint.interlock.free.min, most: joint.interlock.free.max },
      });
  }
  return couplings;

  function join(follower: string, law: IAutoMovieJointCoupling): void {
    if (!single(follower, law.leader)) return;
    const id: string = `${follower}#follows`;
    if (law.type === "table")
      couplings.push({ type: "table", id, leader: { of: law.leader }, follower: { of: follower }, rows: law.points });
    else if (law.type === "ratio") {
      const offset: number = law.offset ?? 0;
      couplings.push({
        type: "sum",
        id,
        terms: [
          { coordinate: { of: follower }, factor: 1 },
          ...(law.ratio === 0 ? [] : [{ coordinate: { of: law.leader }, factor: 0 - law.ratio }]),
        ],
        range: { least: offset, most: offset },
      });
    } else
      report.push(rigFinding({
        kind: "uncalculated",
        segments: [],
        value: follower,
        expected: "A ratio or a table",
        reason: `"${follower}" follows "${law.leader}" by a rod, for which a rig has no coupling. It moves freely.`,
        fix: "State the places of both as a table, or the rod as a link that closes a loop.",
      }));
  }

  /** Whether both joints of a coupling have one coordinate. One that has not is named. */
  function single(bound: string, other: string): boolean {
    const wrong: readonly string[] = [bound, other].filter((id) => !moving.has(id));
    if (wrong.length > 0)
      report.push(rigFinding({
        kind: "unsupported",
        segments: [],
        value: bound,
        expected: "Two joints that each turn or slide about one axis",
        reason: `"${bound}" is coupled with "${other}", and ${wrong.map((id) => `"${id}"`).join(" and ")} has no single coordinate. The coupling is left out.`,
        fix: "State it in `entity.rig.couplings`, where `{ of, axis }` names one coordinate of such a joint, or couple joints of one axis.",
      }));
    return wrong.length === 0;
  }
}
