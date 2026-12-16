import type { IArchetypeBinding } from "./IArchetypeBinding";

/** A structural branch. Only bindings of this branch can exchange facts. */
export interface IArchetypePlan<I, O> {
  bind(inputs: Readonly<I>, prior?: IArchetypeBinding<I, O>): IArchetypeBinding<I, O>;
}
