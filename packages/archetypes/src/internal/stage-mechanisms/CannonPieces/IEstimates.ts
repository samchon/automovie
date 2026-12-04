import type { IEstimatesCarriage } from "./IEstimatesCarriage";
import type { IEstimatesSwivel } from "./IEstimatesSwivel";

/** The `ESTIMATES`. */
export interface IEstimates {
  tube: number;
  trunnion: number;
  carriage: Readonly<IEstimatesCarriage>;
  elevation: number;
  depression: number;
  vent: number;
  mortar: number;
  bed: number;
  swivel: Readonly<IEstimatesSwivel>;
}
