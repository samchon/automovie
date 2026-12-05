/** One orbital section row: its station, four extents, mm, and optional shoulder shares. */
export interface HumanF1EyeConstructionSection {
  station: number;
  upper: number;
  lower: number;
  lateral: number;
  medial: number;
  shoulders?: [
    lateralUpper: number,
    lateralLower: number,
    medialUpper: number,
    medialLower: number,
  ];
}
