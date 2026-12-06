
export interface IFormationCadenceCue {
  start: number;
  end: number;
  gait: string;
  distance: number;
  turn: number;
  ratio: (t: number) => number;
}
