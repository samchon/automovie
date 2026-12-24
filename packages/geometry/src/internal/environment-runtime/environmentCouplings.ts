import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCoupling,
} from "@automovie/interface";

import { renameLeaders } from "../articulated-rig/renameLeaders";
import { modelState } from "../model-runtime/modelState";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { placedJoints } from "./placedJoints";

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
  const known: Map<string, IEnvironmentState.IJoint> = new Map(joints.map((joint) => [joint.id, joint]));
  const added: Set<string> = new Set();
  for (const { coupling, segments } of couplings) attempt(segments, () => {
    const { id } = find(coupling);
    if (laws.some((law) => law.id === id))
      throw new RangeError(`${named(coupling)} follows something already`);
    const law = { id, follows: held(renameLeaders(coupling.follows, (leader) => find(leader).id)!) };
    // It throws at a law that cannot be read, so the ones before it stay.
    modelState({ joints, model: { affordances: [...laws, law] } });
    laws.push(law);
  });

  function named({ thing, joint }: IAutoMovieEnvironmentCoupling.IJoint): string {
    return `Joint "${joint}" of "${thing.join("/")}"`;
  }

  /** The joint of a placed thing, whose others and own couplings come with it. */
  function find(asked: IAutoMovieEnvironmentCoupling.IJoint): IEnvironmentState.IJoint {
    const path = asked.thing as IAutoMovieEnvironmentAnchor["path"];
    const thing: string = qualify(path);
    const placed = things.get(thing);
    if (placed && !added.has(thing)) {
      added.add(thing);
      for (const joint of placedJoints(qualify, placed.path, placed.model)) {
        joints.push(joint);
        known.set(joint.id, joint);
      }
      for (const { id, follows } of placed.model.publication.model.affordances)
        if (follows) laws.push({ id: qualify([...path, id]), follows: renameLeaders(follows, (leader) => qualify([...path, leader]))! });
    }
    const joint: IEnvironmentState.IJoint | undefined = known.get(qualify([...path, asked.joint]));
    if (joint) return joint;
    const values: string[] = joints.filter((one) => qualify(one.thing) === thing).map((one) => one.joint);
    throw new EnvironmentFault([], `${named(asked)} is not there`, values.length ? { kind: "alternatives", values } : undefined);
  }

  /** The same law with the outer rows of its tables kept to the ends of their leaders. */
  function held(follows: IAutoMovieAffordanceCoupling): IAutoMovieAffordanceCoupling {
    if (follows.type === "sum")
      return { ...follows, terms: follows.terms.map((term) => (term.type === "table" ? { ...term, table: reaching(term) } : term)) };
    return follows.type === "table" && !follows.reversible ? { ...follows, table: reaching(follows) } : follows;
  }

  function reaching(
    { id, table }: { readonly id: string; readonly table: readonly IAutoMovieAffordanceCoupling.IPoint[] },
  ): IAutoMovieAffordanceCoupling.IPoint[] {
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
