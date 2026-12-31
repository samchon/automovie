import type { AutoMovieArchetypeExerciseMat } from "../../../../templates/gym/AutoMovieArchetypeExerciseMat";

/** What a mat of each kind is called, and its colour where the author states none. */
export const EXERCISE_MAT_LOOKS: Readonly<
  Record<AutoMovieArchetypeExerciseMat.Kind, Readonly<{ name: string; color: string }>>
> = {
  yoga: { name: "yoga mat", color: "#6a5acd" },
  gym: { name: "gym mat", color: "#2c2f33" },
};
