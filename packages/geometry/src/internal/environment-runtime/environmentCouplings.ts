import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCoupling,
} from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { readJointLaw } from "../articulated-rig/readJointLaw";
import { renameLaw } from "../articulated-rig/renameLaw";
import { modelState } from "../model-runtime/modelState";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { modelControlNames } from "./modelControlNames";
import { placedJoints } from "./placedJoints";
import { resolveModelControl } from "./resolveModelControl";

/**
 * Tie the joints of the placed things as their couplings state, in one record that is read
 * as the one of a single model. A coupling that cannot hold is told and left out.
 *
 * @param things What is placed, by its qualified path.
 */
export function environmentCouplings(
  { state: { mechanism }, couplings, qualify, attempt }: Pick<IEnvironmentBuilder, "state" | "couplings" | "qualify" | "attempt">,
  things: ReadonlyMap<string, { readonly path: IAutoMovieEnvironmentAnchor["path"]; readonly model: IEnvironmentInput.IModel }>,
): void {
  const { joints, laws } = mechanism;
  const known: Map<string, IEnvironmentState.IJoint> = new Map(
    joints.map((joint) => [joint.id, joint]),
  );
  const added: Set<string> = new Set();
  for (const { coupling, segments } of couplings) attempt(segments, () => {
    const read = readJointLaw(coupling, (joint) => find(joint).id);
    if (!read)
      throw new RangeError("A joint of a place follows by a table, or by a sum of 0 whose first term is that joint alone");
    if (laws.some((law) => law.id === read.id))
      throw new RangeError(`${named(coupling.type === "table" ? coupling.follower : coupling.terms[0]!.coordinate)} follows something already`);
    const law: IJointLaw = { ...read, terms: read.terms.map((term) => (term.type === "table" ? { ...term, table: reaching(term) } : term)) };
    // It throws at a law that cannot be read, so the ones before it stay.
    modelState({ joints, laws: [...laws, law] });
    laws.push(law);
  });

  function named(
    { thing, joint }: IAutoMovieEnvironmentCoupling.IJoint,
  ): string {
    return `Joint "${joint}" of "${thing.join("/")}"`;
  }

  /** The joint of a placed thing, whose others and own couplings come with it. */
  function find(
    asked: IAutoMovieEnvironmentCoupling.IJoint,
  ): IEnvironmentState.IJoint {
    const path = asked.thing as IAutoMovieEnvironmentAnchor["path"];
    const thing: string = qualify(path);
    const placed = things.get(thing);
    if (placed && !added.has(thing)) {
      added.add(thing);
      for (const joint of placedJoints(qualify, placed.path, placed.model)) {
        joints.push(joint);
        known.set(joint.id, joint);
      }
      for (const law of placed.model.laws)
        laws.push(renameLaw(law, (id) => qualify([...path, id]))!);
    }
    const targetJoint: string | undefined = placed
      ? resolveModelControl(placed.model, asked.joint)
      : asked.joint;
    const joint: IEnvironmentState.IJoint | undefined =
      targetJoint !== undefined
        ? known.get(qualify([...path, targetJoint]))
        : undefined;
    if (joint) return joint;
    const values: string[] = placed
      ? modelControlNames(placed.model)
      : joints.filter((one) => qualify(one.thing) === thing).map(
          (one) => one.joint,
        );
    throw new EnvironmentFault(
      [],
      `${named(asked)} is not there`,
      values.length ? { kind: "alternatives", values } : undefined,
    );
  }

  /** The rows of a table with the outer ones kept to the ends of their leader. */
  function reaching(
    { id, table }: IJointLaw.ITable & Pick<IJointLaw.ITerm, "id">,
  ): readonly IJointLaw.IRow[] {
    const range = known.get(id)!.axes[0]?.range;
    const [first, last] = [table[0], table.at(-1)];
    if (!range || !first || !last) return [...table];
    return [
      ...(range[0] < first.leader ? [{ leader: range[0], follower: first.follower }] : []),
      ...table,
      ...(range[1] > last.leader ? [{ leader: range[1], follower: last.follower }] : []),
    ];
  }
}
