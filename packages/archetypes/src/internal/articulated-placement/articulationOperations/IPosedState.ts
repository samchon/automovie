import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

export interface IPosedState {
  travels: ReadonlyMap<string, number>;
  motion: (place: number) => AutoMovieArchetypeFrame.IMotion;
}
