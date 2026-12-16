import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { IHumanSkinPreparationMouthLod } from "../internal/skin-rig/archive/IHumanSkinPreparationMouthLod";
import type { IHumanEyeGlobeParams } from "../internal/head/eye-construction/IHumanEyeGlobeParams";

/** Serializable recipes. Loft readers and placement callbacks stay local. */
export type IHumanPieceTask =
  | {
      readonly group: "eye";
      readonly params: IHumanEyeGlobeParams;
      readonly frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
      readonly chord: number;
      readonly grid?: ReadonlyMap<string, IAutoMovieConstructionRealization.IFaceGrid>;
    }
  | {
      readonly group: "upper" | "lower" | "tongue";
      /** Loft station spacing in millimetres. */
      readonly partStepMm: number;
      /** Effective tessellation chord in metres after any LOD override. */
      readonly chord: number;
      readonly mouth: IAutoMovieHumanOralAnatomy;
      readonly lod?: IHumanSkinPreparationMouthLod;
    };
