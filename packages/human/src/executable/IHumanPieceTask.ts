import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { IHumanSkinPreparationMouthLod } from "../internal/skin-rig/archive/IHumanSkinPreparationMouthLod";

/** Serializable recipes. Loft readers and placement callbacks stay local. */
export type IHumanPieceTask =
  | {
      readonly group: "eye";
      readonly frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
      readonly chord: number;
      readonly grid?: ReadonlyMap<string, IAutoMovieConstructionRealization.IFaceGrid>;
    }
  | {
      readonly group: "upper" | "lower" | "tongue";
      readonly mouth: IAutoMovieHumanOralAnatomy;
      readonly lod?: IHumanSkinPreparationMouthLod;
    };
