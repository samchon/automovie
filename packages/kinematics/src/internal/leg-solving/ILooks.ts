import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";

/**
 * Every look of one play by its place in it: the pass over the steps, the step and which look of the step it was.
 *
 * It holds what each was handed and its answer, and nothing that was only prepared for it.
 */
export type ILooks = ReadonlyMap<string, AutoMovieKinematicsBaseChecking.ILast>;
