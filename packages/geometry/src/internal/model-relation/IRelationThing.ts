import type { IRelationBody } from "./IRelationBody";

/** A part or site that a relation names, after its repeat is expanded. */
export interface IRelationThing {
  readonly name: string;
  readonly bodies: readonly IRelationBody[];
}
