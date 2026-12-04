import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

/**
 * The trunk's motion at a share of a pose.
 */
export type Trunk = (share: number) => AutoMovieArchetypeFrame.IMotion;
