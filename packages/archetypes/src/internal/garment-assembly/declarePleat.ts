import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";

export function declarePleat(
  { id, ridge, valley, angle = 180, ...fold }: G.IPleat,
): G.IPart {
  return {
    folds: [
      { ...fold, id: `${id}.ridge`, points: ridge, degrees: -angle },
      { ...fold, id: `${id}.valley`, points: valley, degrees: angle },
    ],
    limits: [
      {
        path: `${id}.angle`,
        value: angle,
        above: 0,
        maximum: 180,
        reason: "a pleat turns at most half a revolution",
      },
    ],
  };
}
