import { AutoMovieArchetypeGarmentSeam } from "../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import type { AutoMovieArchetypeGarmentDraft } from "../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type { AutoMovieArchetypeGarmentBlock } from "../../../templates/mechanisms/AutoMovieArchetypeGarmentBlock";
import { trapezoidBlock } from "./trapezoidBlock";

/** Draft a front and back bodice block from their arcs, joined at both sides. */
export function declareBodiceBlock(
  input: AutoMovieArchetypeGarmentBlock.IBodiceInput,
): AutoMovieArchetypeGarmentDraft.IPart {
  const front = trapezoidBlock(
    {
      id: `${input.id}.front`,
      measure: input.front,
      ease: input.ease,
      hem: input.hem,
      length: input.length,
      allowance: input.allowance,
      ...(input.grain === undefined ? {} : { grain: input.grain }),
      ...(input.fabric === undefined ? {} : { fabric: input.fabric }),
      ...(input.plies === undefined ? {} : { plies: input.plies }),
      ...(input.spacing === undefined ? {} : { spacing: input.spacing }),
      ...(input.dart === undefined ? {} : { dart: input.dart }),
    },
    `${input.id}.front`,
  );
  const back = trapezoidBlock(
    {
      id: `${input.id}.back`,
      measure: input.back,
      ease: input.ease,
      hem: input.hem,
      length: input.length,
      allowance: input.allowance,
      ...(input.grain === undefined ? {} : { grain: input.grain }),
      ...(input.fabric === undefined ? {} : { fabric: input.fabric }),
      ...(input.plies === undefined ? {} : { plies: input.plies }),
      ...(input.spacing === undefined ? {} : { spacing: input.spacing }),
      ...(input.dart === undefined ? {} : { dart: input.dart }),
    },
    `${input.id}.back`,
  );
  const left = AutoMovieArchetypeGarmentSeam.join({
    id: `${input.id}.left`,
    a: front.ports.left!,
    b: back.ports.right!,
  });
  const right = AutoMovieArchetypeGarmentSeam.join({
    id: `${input.id}.right`,
    a: front.ports.right!,
    b: back.ports.left!,
  });
  const sewSide = (
    piece: (typeof front.pieces)[number],
  ): (typeof front.pieces)[number] => ({
    ...piece,
    runs: piece.runs.map((run) => {
      if (run.id !== "left" && run.id !== "right") return run;
      const { opening: _opening, ...sewn } = run;
      return sewn;
    }),
  });
  return {
    figures: [...(front.figures ?? []), ...(back.figures ?? [])],
    pieces: [...front.pieces.map(sewSide), ...back.pieces.map(sewSide)],
    seams: [...(left.seams ?? []), ...(right.seams ?? [])],
    limits: [...(front.limits ?? []), ...(back.limits ?? [])],
  };
}
