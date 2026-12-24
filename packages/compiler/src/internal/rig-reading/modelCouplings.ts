import type {
  IAutoMovieJointCoupling,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { rigFinding } from "./rigFinding";

/**
 * Make the couplings that a model states between its joints.
 *
 * A follower at a fixed ratio `r` keeps `follower − r · leader` at one value, and at a
 * ratio of 0 it alone keeps it. A measured one follows by its table, and a slider by the crank and the
 * rod that drive it. A joint that another one has to free is latched.
 *
 * A coupling binds the places of both alike, whichever moves. A follower that cannot drive its
 * leader is a statement about forces, and the coupling then bears what pushes it.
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
      if (follows === undefined) continue;
      const both: Pick<IAutoMovieJointCoupling, "leader" | "reversible"> =
        {
          leader: follows.id,
          ...(follows.reversible === undefined ? {} : { reversible: follows.reversible }),
        };
      join(
        id,
        follows.type === "ratio"
          ? { type: "ratio", ...both, ratio: follows.ratio }
          : { type: "table", ...both, points: follows.table },
      );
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
    const both = {
      id: `${follower}#follows`,
      leader: { of: law.leader },
      follower: { of: follower },
    };
    const holds: { readonly holds?: true } = law.reversible === false
      ? { holds: true }
      : {};
    if (law.type === "table")
      couplings.push({ type: "table", ...both, rows: law.points, ...holds });
    else if (law.type === "crankSlider") {
      const { crank, rod, offset, dead } = law;
      couplings.push({
        type: "rod",
        ...both,
        crank,
        rod,
        ...(offset === undefined ? {} : { offset }),
        ...(dead === undefined ? {} : { dead }),
        ...holds,
      });
    } else {
      const offset: number = law.offset ?? 0;
      couplings.push({
        type: "sum",
        id: both.id,
        terms: [
          { coordinate: both.follower, factor: 1 },
          ...(law.ratio === 0 ? [] : [{ coordinate: both.leader, factor: 0 - law.ratio }]),
        ],
        range: { least: offset, most: offset },
        // One that stands at its offset alone has no leader that it could drive.
        ...(holds.holds === undefined || law.ratio === 0 ? {} : { holds: both.follower }),
      });
    }
  }

  /** Whether both joints of a coupling have one coordinate. One that has not is named. */
  function single(bound: string, other: string): boolean {
    const wrong: readonly string[] = [bound, other].filter(
      (id) => !moving.has(id),
    );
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
