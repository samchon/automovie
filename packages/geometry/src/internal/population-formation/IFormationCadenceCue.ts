export interface IFormationCadenceCue {
  start: number;
  end: number;
  gait: string | null;
  distance: number;
  turn: number;
  ratio: (t: number) => number;
}
