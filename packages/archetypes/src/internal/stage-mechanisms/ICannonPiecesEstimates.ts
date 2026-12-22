import type { ICannonPiecesEstimatesCarriage } from "./ICannonPiecesEstimatesCarriage";
import type { ICannonPiecesEstimatesSwivel } from "./ICannonPiecesEstimatesSwivel";

/** Authored sizes of the naval gun, the mortar and the swivel gun. */
export interface ICannonPiecesEstimates {
  tube: number;
  trunnion: number;
  carriage: Readonly<ICannonPiecesEstimatesCarriage>;
  elevation: number;
  depression: number;
  vent: number;
  mortar: number;
  bed: number;
  swivel: Readonly<ICannonPiecesEstimatesSwivel>;
}
