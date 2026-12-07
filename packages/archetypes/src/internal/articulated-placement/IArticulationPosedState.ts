import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/** Resolved travels and the per-contact motion of an articulation state. */
export interface IArticulationPosedState {
  travels: ReadonlyMap<string, number>;
  motion: (place: number) => AutoMovieArchetypeFrame.IMotion;
}
