import type { AutoMovieArchetypeExerciseMat } from "../../gym/AutoMovieArchetypeExerciseMat";

export interface IExerciseMatSize {
  name: AutoMovieArchetypeExerciseMat.Size | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeExerciseMat.Dimension, number>>
  >;
}
