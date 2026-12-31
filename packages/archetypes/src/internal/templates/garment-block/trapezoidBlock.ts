import { AutoMovieArchetypeGarmentMeasure } from "../../../primitives/garment/AutoMovieArchetypeGarmentMeasure";
import { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { AutoMovieArchetypeGarmentBlock } from "../../../templates/mechanisms/AutoMovieArchetypeGarmentBlock";

/** Draft one trapezoid block from a symbolic measure and signed ease. */
export function trapezoidBlock(
  input: AutoMovieArchetypeGarmentBlock.ITrapezoidBlock,
  id: string = input.id,
): AutoMovieArchetypeGarmentPiece.IBlock {
  const block = AutoMovieArchetypeGarmentPiece.trapezoid({
    id,
    waist: AutoMovieArchetypeGarmentMeasure.formula(
      AutoMovieArchetypeGarmentMeasure.sum([input.measure, input.ease]),
    ),
    ease: 0,
    hem: input.hem,
    length: input.length,
    grain: input.grain ?? { x: 0, y: 1 },
    allowance: input.allowance,
    ...(input.dart === undefined ? {} : { dart: input.dart }),
  });
  return {
    ...block,
    pieces: block.pieces.map((piece) => ({
      ...piece,
      ...(input.fabric === undefined ? {} : { fabric: input.fabric }),
      ...(input.plies === undefined ? {} : { plies: input.plies }),
      ...(input.spacing === undefined ? {} : { spacing: input.spacing }),
    })),
  };
}
