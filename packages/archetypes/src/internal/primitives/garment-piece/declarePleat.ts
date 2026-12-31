import type { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../../primitives/garment/AutoMovieArchetypeGarmentSeam";

/** A ridge and valley fold in the same direction with opposite rest angles. */
export function declarePleat({
  id,
  ridge,
  valley,
  angle = 180,
  ...fold
}: AutoMovieArchetypeGarmentPiece.IPleat): AutoMovieArchetypeGarmentPiece.IPart {
  const turn = `${id}.angle`;
  const ridgeFold = AutoMovieArchetypeGarmentSeam.fold({
    ...fold,
    id: `${id}.ridge`,
    points: ridge,
    degrees: { at: 0, plus: { [turn]: -1 } },
  });
  const valleyFold = AutoMovieArchetypeGarmentSeam.fold({
    ...fold,
    id: `${id}.valley`,
    points: valley,
    degrees: { at: 0, plus: { [turn]: 1 } },
  });
  return {
    figures: [{ id: turn, value: angle }],
    folds: [...ridgeFold.folds!, ...valleyFold.folds!],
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
