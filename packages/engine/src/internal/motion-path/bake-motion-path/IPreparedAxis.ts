export interface IPreparedAxis {
  value: (u: number) => number;
  first: (u: number) => number;
  second: (u: number) => number;
}
