/** One canonical semantic UV/UDIM chart definition for a human figure. */
export interface IHumanCanonicalChartEntry {
  /** Stable semantic region identifier, independent of component array order. */
  readonly id:
    | "skin"
    | "leftEyeInterior"
    | "leftEyeExterior"
    | "rightEyeInterior"
    | "rightEyeExterior"
    | "teethAndGums"
    | "tongue";

  /** Mari / OpenUSD UDIM tile number, starting at 1001. */
  readonly tile: number;

  /** Integer U offset `(tile - 1001) % 10`. */
  readonly uOffset: number;

  /** Integer V offset `floor((tile - 1001) / 10)`. */
  readonly vOffset: number;
}
