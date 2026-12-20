/** One lattice column during preparation, with its settled film history. */
export interface IImprintColumn {
  x: number;
  z: number;
  height: number;
  history: [time: number, displacement: number][];
}
