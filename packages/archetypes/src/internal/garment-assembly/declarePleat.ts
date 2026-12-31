import type { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";

export function declarePleat(
  { id, ridge, valley, angle = 180, ...fold }: AutoMovieArchetypeGarment.IPleat,
): AutoMovieArchetypeGarment.IPart {
  const turn = `${id}.angle`;
  return {
    figures: [{ id: turn, value: angle }],
    folds: [
      { ...fold, id: `${id}.ridge`, points: ridge, degrees: { at: 0, plus: { [turn]: -1 } } },
      { ...fold, id: `${id}.valley`, points: valley, degrees: { at: 0, plus: { [turn]: 1 } } },
    ],
    limits: [
      {
        path: `${id}.angle`,
        when: fold.when,
        value: angle,
        above: 0,
        maximum: 180,
        reason: "a pleat turns at most half a revolution",
      },
    ],
  };
}
