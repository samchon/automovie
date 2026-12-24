import type {
  IAutoMovieHumanOralAnatomy,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IHumanFaceUnitsFollowers } from "../face-units/IHumanFaceUnitsFollowers";
import type { IHumanRigidMotion } from "../face-units/IHumanRigidMotion";
import type { IHumanHarmonicProfile } from "./IHumanHarmonicProfile";
import type { IHumanJawTargetRig } from "./IHumanJawTargetRig";
import type { IHumanMouthLiningField } from "./IHumanMouthLiningField";
import type { IHumanSkinSubStageProfile } from "./IHumanSkinSubStageProfile";
import type { prepareHumanSkinTargetShape } from "./prepareHumanSkinTargetShape";

/** Face-unit donors and the recipient's material and joint binding. */
export interface IHumanJawTargetInput {
  jaw: IHumanJawTargetRig;
  method: "linear" | "dual-quaternion";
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
  /** All sparse donor targets, before completing any normal fan. */
  carried: readonly IAutoMovieMeshMorphTarget[];
  /** The direct donors remaining after routing the jaw and the eyes. */
  face?: readonly IAutoMovieMeshMorphTarget[];
  motions: ReadonlyMap<string, IHumanRigidMotion>;
  lining: readonly number[];
  liningField?: IHumanMouthLiningField | null;
  mouth?: IAutoMovieHumanOralAnatomy;
  rimSides?: Int8Array;
  /** Lip of each skin vertex beside the mouth, where the skin names one. */
  lipSides?: Int8Array;
  lipContact?: (z: number) => number;
  followers: IHumanFaceUnitsFollowers | null;
  shape: ReturnType<typeof prepareHumanSkinTargetShape>;
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void;
  harmonicProfile?: IHumanHarmonicProfile;
}
