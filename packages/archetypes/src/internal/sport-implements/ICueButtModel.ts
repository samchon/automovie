import type { AutoMovieArchetypeCue } from "../../sport/equipment/AutoMovieArchetypeCue";

export interface ICueButtModel {
  name: AutoMovieArchetypeCue.Butt;
  figures: Readonly<{ butt: number }>;
}
