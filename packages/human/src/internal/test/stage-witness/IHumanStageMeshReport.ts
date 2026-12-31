import type { HumanStageWitnessStage } from "./HumanStageWitnessStage";
import type { IHumanStageWitnessFinding } from "./IHumanStageWitnessFinding";

/** Independent physical inspection summary for one pipeline stage. */
export interface IHumanStageMeshReport {
  readonly stage: HumanStageWitnessStage;
  readonly vertices: number;
  readonly edges: number;
  readonly triangles: number;
  readonly eulerCharacteristic: number;
  readonly components: number;
  readonly closedSphereLike: boolean;
  readonly openEdges: number;
  readonly nonManifoldEdges: number;
  readonly nonManifoldVertices: number;
  readonly reversedFaces: number;
  readonly selfIntersections: number;
  /** Maximum drift in metres of a referenced point outside the edited band. */
  readonly outside?: { readonly row: number; readonly distance: number };
  readonly findings: readonly IHumanStageWitnessFinding[];
}
