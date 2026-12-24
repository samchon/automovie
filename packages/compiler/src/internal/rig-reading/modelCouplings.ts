import { AutoMovieGeometryAffordanceAdmissionOperations } from "@automovie/geometry";
import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieRigCoupling,
  IAutoMovieRigCouplingSum,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { rigFinding } from "./rigFinding";

const couplingLeaders = AutoMovieGeometryAffordanceAdmissionOperations.couplingLeaders;
const couplingTerms = AutoMovieGeometryAffordanceAdmissionOperations.couplingTerms;

/**
 * Make the couplings that a model states between its joints.
 *
 * A follower at a fixed ratio `r` keeps `follower − r · leader` at 0, and at a ratio of 0
 * it alone keeps it. A measured one follows by its table. One with several leaders keeps
 * the same sum with a term for each.
 *
 * A coupling binds the places of both alike, whichever moves. A follower that cannot drive its
 * leader is a statement about forces, and the coupling then bears what pushes it.
 *
 * A joint that is held at 0 counts like any other, so its law keeps the other one at a
 * single value. A coupling that a rig cannot hold is left out with an error, and its joints
 * move freely.
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): two joints held by a linear polynomial.
 */
export function modelCouplings(
  source: Pick<IModelSource, "affordances">,
  tree: IModelTree,
  report: IRigFinding[],
): readonly IAutoMovieRigCoupling[] {
  const moving: ReadonlySet<string> = new Set(
    tree.joints
      .filter((joint) => joint.motion.type === "axes" && joint.motion.axes.length === 1)
      .map((joint) => joint.id),
  );
  const couplings: IAutoMovieRigCoupling[] = [];
  for (const { id, follows } of source.affordances)
    if (follows !== undefined) join(id, follows);
  return couplings;

  function join(follower: string, law: IAutoMovieAffordanceCoupling): void {
    const terms = couplingTerms(law);
    if (!single(follower, couplingLeaders(law))) return;
    const id: string = `${follower}#follows`;
    const followed = { of: follower };
    const holds: { readonly holds?: true } = law.reversible === false
      ? { holds: true }
      : {};
    if (law.type === "table")
      couplings.push({ type: "table", id, leader: { of: law.id }, follower: followed, rows: law.table, ...holds });
    else
      couplings.push({
        type: "sum",
        id,
        terms: [
          { coordinate: followed, factor: 1 },
          ...terms.flatMap((term): IAutoMovieRigCouplingSum.ITerm[] => {
            const read = { coordinate: { of: term.id }, ...(term.times === undefined ? {} : { times: { of: term.times } }) };
            if (term.type === "table")
              return [{ ...read, factor: -1, table: { rows: term.table.map((row) => ({ at: row.leader, value: row.follower })) } }];
            return term.ratio === 0 ? [] : [{ ...read, factor: 0 - term.ratio }];
          }),
        ],
        range: { least: 0, most: 0 },
        // One that stands at 0 alone has no leader that it could drive.
        ...(holds.holds === undefined || (law.type === "ratio" && law.ratio === 0) ? {} : { holds: followed }),
      });
  }

  /** Whether all joints of a coupling have one coordinate. One that has not is named. */
  function single(bound: string, leaders: readonly string[]): boolean {
    const wrong: readonly string[] = [bound, ...leaders].filter(
      (id) => !moving.has(id),
    );
    if (wrong.length > 0)
      report.push(rigFinding({
        kind: "unsupported",
        segments: [],
        value: bound,
        expected: "Joints that each turn or slide about one axis",
        reason: `"${bound}" is coupled with ${leaders.map((id) => `"${id}"`).join(" and ")}, and ${wrong.map((id) => `"${id}"`).join(" and ")} has no single coordinate. The coupling is left out.`,
        fix: "State it in `rig.couplings`, where `{ of, axis }` names one coordinate of such a joint, or couple joints of one axis.",
      }));
    return wrong.length === 0;
  }
}
