export interface Section {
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
