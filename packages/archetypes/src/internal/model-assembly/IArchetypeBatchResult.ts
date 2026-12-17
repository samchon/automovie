import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

/** Detached successes and local findings for the requested output families. */
export interface IArchetypeBatchResult<
  Id extends string,
  Dimension extends string,
> {
  model?: AutoMovieArchetype.IConstruction<Id, Dimension>;
  properties?: AutoMovieArchetype.IAdmission<AutoMovieArchetype.IOutputs<Id, Dimension>["properties"]>;
  centerOfMass?: AutoMovieArchetype.IAdmission<AutoMovieArchetype.IOutputs<Id, Dimension>["centerOfMass"]>;
  totalMass?: AutoMovieArchetype.IAdmission<number>;
  parts?: Map<string, AutoMovieArchetype.IAdmission<number>>;
  contacts?: Map<Id, AutoMovieArchetype.IAdmission<AutoMovieArchetype.IOutputs<Id, Dimension>["affordance"]>>;
  sites?: AutoMovieArchetype.IAdmission<AutoMovieArchetype.IOutputs<Id, Dimension>["site"]>[];
}
