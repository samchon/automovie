import { AutoMovieArchetypeGarmentMeasure } from "../../../primitives/garment/AutoMovieArchetypeGarmentMeasure";
import { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { AutoMovieArchetypeGarmentBlock } from "../../../templates/mechanisms/AutoMovieArchetypeGarmentBlock";

/** Draft one strip block from a symbolic measure and signed ease. */
export function stripBlock(
  input: AutoMovieArchetypeGarmentBlock.IStripBlock,
  id: string = input.id,
): AutoMovieArchetypeGarmentPiece.IBlock {
  const width = `${id}.width`;
  const block = AutoMovieArchetypeGarmentPiece.strip({
    id,
    width,
    length: input.length,
    allowance: input.allowance,
    grain: input.grain ?? { x: 0, y: 1 },
    free: {
      bottom: `${id}.bottom`,
      right: `${id}.right`,
      top: `${id}.top`,
      left: `${id}.left`,
      ...input.free,
    },
  });
  const figure = AutoMovieArchetypeGarmentMeasure.figure(
    width,
    AutoMovieArchetypeGarmentMeasure.formula(
      AutoMovieArchetypeGarmentMeasure.sum([input.measure, input.ease]),
    ),
  );
  return {
    ...block,
    figures: [figure, ...(block.figures ?? [])],
    pieces: block.pieces.map((piece) => ({
      ...piece,
      ...(input.fabric === undefined ? {} : { fabric: input.fabric }),
      ...(input.plies === undefined ? {} : { plies: input.plies }),
      ...(input.spacing === undefined ? {} : { spacing: input.spacing }),
    })),
  };
}
