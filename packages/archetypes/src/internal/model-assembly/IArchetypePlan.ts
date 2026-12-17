import type { IArchetypeBinding } from "./IArchetypeBinding";

/** A structural branch. Only bindings of this branch can exchange facts. */
export interface IArchetypePlan<I, O> {
  /** Capture admitted plain data by value. A later edit cannot change an earlier binding. */
  bind(
    inputs: Readonly<I>,
    prior?: IArchetypeBinding<I, O>,
  ): IArchetypeBinding<I, O>;
}
