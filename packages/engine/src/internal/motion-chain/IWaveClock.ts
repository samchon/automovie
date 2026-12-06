export interface IWaveClock {
  speed: number;
  omega: number;
  spatial: (distance: number) => number;
  temporal: (t: number) => number;
}
