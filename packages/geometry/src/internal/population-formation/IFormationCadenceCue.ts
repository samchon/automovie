export interface IFormationCadenceCue {
  start: number;
  end: number;
  motion: string | null;
  distance: number;
  turn: number;
  ratio: (t: number) => number;
}
