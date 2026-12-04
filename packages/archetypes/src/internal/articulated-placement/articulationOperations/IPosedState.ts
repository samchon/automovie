import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

/** Resolved travels and the per-contact motion of an articulation state. */
export interface IPosedState {
  travels: ReadonlyMap<string, number>;
  motion: (place: number) => AutoMovieArchetypeFrame.IMotion;
}
