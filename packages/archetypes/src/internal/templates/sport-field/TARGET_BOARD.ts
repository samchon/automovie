import type { AutoMovieArchetypeTarget } from "../../../templates/sport/field/AutoMovieArchetypeTarget";

export const TARGET_BOARD = (radius: number): AutoMovieArchetypeTarget.IRing["to"] => ({ operator: "/", left: radius, right: 0.17 });
