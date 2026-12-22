import type { ICannonPiecesSizesCarriage } from "./ICannonPiecesSizesCarriage";
import type { ICannonPiecesSizesSwivel } from "./ICannonPiecesSizesSwivel";

/** Authored sizes of the naval gun, the mortar and the swivel gun. */
export interface ICannonPiecesSizes {
  tube: number;
  trunnion: number;
  carriage: Readonly<ICannonPiecesSizesCarriage>;
  elevation: number;
  depression: number;
  vent: number;
  mortar: number;
  bed: number;
  swivel: Readonly<ICannonPiecesSizesSwivel>;
}
