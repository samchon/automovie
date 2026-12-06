export interface IMark {
  orderedSpeed: number;
  at: (speed: number) => number;
}
