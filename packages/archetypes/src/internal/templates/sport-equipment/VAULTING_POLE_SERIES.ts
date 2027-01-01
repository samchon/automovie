import type { AutoMovieArchetypeVaultingPole } from "../../../templates/sport/equipment/AutoMovieArchetypeVaultingPole";

export const VAULTING_POLE_SERIES: Readonly<Record<AutoMovieArchetypeVaultingPole.Series, Readonly<Partial<Record<AutoMovieArchetypeVaultingPole.Dimension, number>>>>> = { "235": { length: 7 * 0.3048 + 8 * 0.0254 }, "305": { length: 10 * 0.3048, rating: 90 * 0.45359237 }, "520": { length: 17 * 0.3048 + 0.0254 } };
