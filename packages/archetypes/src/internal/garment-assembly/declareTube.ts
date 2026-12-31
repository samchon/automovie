import { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";

/** Opposite side seams leave the two ends independent. */
export function declareTube(
  { id, width, front, back, top, bottom, ...strip }: AutoMovieArchetypeGarment.ITube,
): AutoMovieArchetypeGarment.IBlock {
  const face = (name: string, placement?: AutoMovieArchetypeGarment.IStrip["placement"]): AutoMovieArchetypeGarment.IBlock =>
    AutoMovieArchetypeGarment.strip({
      ...strip,
      id: `${id}.${name}`,
      width: `${id}.half`,
      placement,
      free: { top, bottom },
    }, ["bottom", "top"]);
  const a: AutoMovieArchetypeGarment.IBlock = face("front", front);
  const b: AutoMovieArchetypeGarment.IBlock = face("back", back);
  const end = (key: string): AutoMovieArchetypeGarment.IPort => ({
    spans: [...a.ports[key]!.spans, ...b.ports[key]!.spans],
    runs: [...a.ports[key]!.runs, ...b.ports[key]!.runs],
  });
  return {
    figures: [{ id: `${id}.half`, value: { type: "product", values: [width, 0.5] } }],
    pieces: [...a.pieces, ...b.pieces],
    seams: ["left", "right"].flatMap((key, i) =>
      AutoMovieArchetypeGarment.join({ id: `${id}.${key}`, a: a.ports[key]!, b: b.ports[i ? "left" : "right"]! }).seams!),
    limits: [...a.limits!, ...b.limits!],
    ports: { top: end("top"), bottom: end("bottom") },
  };
}
