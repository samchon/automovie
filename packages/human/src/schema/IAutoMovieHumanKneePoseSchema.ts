import type { IAutoMovieHumanKneePose } from "@automovie/interface";

/**
 * Knee flexion and tibial rotation in degrees from neutral. Positive flexion
 * bends the knee and positive rotation turns the tibia externally. Clamped
 * evaluation applies a smaller rotation interval until 90 degrees of flexion.
 */
export type IAutoMovieHumanKneePoseSchema = IAutoMovieHumanKneePose;
