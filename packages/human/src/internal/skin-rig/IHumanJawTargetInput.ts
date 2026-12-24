import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type {
  IAutoMovieHumanOralAnatomy,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IHumanJawTargetRig } from "./IHumanJawTargetRig";
import type { IHumanMouthLiningField } from "./IHumanMouthLiningField";
import type { IHumanSkinSubStageProfile } from "./IHumanSkinSubStageProfile";

/** The jaw's motions, the direct shapes of the face and the binding that carries both. */
export interface IHumanJawTargetInput {
  /** Greatest error of a point of the drawn skin that is allowed, metres. */
  accuracy: number;
  jaw: IHumanJawTargetRig;
  positions: ArrayLike<number>;
  /**
   * Compact runtime rest positions (for example `Float32Array`) used for
   * inverse-skinning and posed-normal evaluation while target geometry keeps
   * `positions` in double precision. Defaults to `positions`.
   */
  restPositions?: ArrayLike<number>;
  indices?: ArrayLike<number>;
  jawWeights: Float64Array;
  redistributeJaw?: (vertex: number, share: number) => number;
  /** The sparse shapes that neither the jaw nor the lids move, before any normal is stored. */
  face?: readonly IAutoMovieMeshMorphTarget[];
  lining: readonly number[];
  liningField?: IHumanMouthLiningField | null;
  mouth?: IAutoMovieHumanOralAnatomy;
  rimSides?: Int8Array;
  /** Lip of each skin vertex beside the mouth, where the skin names one. */
  lipSides?: Int8Array;
  lipContact?: (z: number) => number;
  shape: ReturnType<typeof AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape>;
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void;
}
