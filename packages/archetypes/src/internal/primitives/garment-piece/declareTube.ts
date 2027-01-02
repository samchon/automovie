import type { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import { AutoMovieArchetypeGarmentBand } from "../../../primitives/garment/AutoMovieArchetypeGarmentBand";

/** Opposite side seams leave the two ends independent. */
export function declareTube({
  id,
  width,
  front,
  back,
  top,
  bottom,
  ...strip
}: AutoMovieArchetypeGarmentPiece.ITube): AutoMovieArchetypeGarmentPiece.IBlock {
  const face = (name: string, placement?: AutoMovieArchetypeGarmentPiece.IStrip["placement"]): AutoMovieArchetypeGarmentPiece.IBlock =>
    AutoMovieArchetypeGarmentBand.strip(
      {
        ...strip,
        id: `${id}.${name}`,
        width: `${id}.half`,
        placement,
        free: { top, bottom },
      },
      ["bottom", "top"],
    );
  const a: AutoMovieArchetypeGarmentPiece.IBlock = face("front", front);
  const b: AutoMovieArchetypeGarmentPiece.IBlock = face("back", back);
  const end = (key: string): AutoMovieArchetypeGarmentPiece.IPort => ({
    spans: [...a.ports[key]!.spans, ...b.ports[key]!.spans],
    runs: [...a.ports[key]!.runs, ...b.ports[key]!.runs],
  });
  return {
    figures: [{ id: `${id}.half`, value: { type: "product", values: [width, 0.5] } }],
    pieces: [...a.pieces, ...b.pieces],
    seams: ["left", "right"].flatMap((key, i) =>
      AutoMovieArchetypeGarmentSeam.join({ id: `${id}.${key}`, a: a.ports[key]!, b: b.ports[i ? "left" : "right"]! }).seams!),
    limits: [...a.limits!, ...b.limits!],
    ports: { top: end("top"), bottom: end("bottom") },
  };
}
