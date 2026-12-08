/** A note's mechanical occupancy and audible event in passage seconds. */
export interface IHumanVoiceTiming {
  at: number;
  release: number;
  contact: number;
  clear: number;
  attack?: number;
  released?: number;
  sound?: number;
  site?: string;
}
