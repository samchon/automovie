import { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";

/** Opposite side seams leave the two ends independent. */
export function declareTube(
  { id, width, front, back, top, bottom, ...strip }: G.ITube,
): G.IBlock {
  const face = (name: string, placement?: G.IStrip["placement"]): G.IBlock =>
    G.strip({
      ...strip,
      id: `${id}.${name}`,
      width: `${id}.half`,
      placement,
      free: { top, bottom },
    }, ["bottom", "top"]);
  const a: G.IBlock = face("front", front);
  const b: G.IBlock = face("back", back);
  const end = (key: string): G.IPort => ({
    spans: [...a.ports[key]!.spans, ...b.ports[key]!.spans],
    runs: [...a.ports[key]!.runs, ...b.ports[key]!.runs],
  });
  return {
    figures: [{ id: `${id}.half`, value: { type: "product", values: [width, 0.5] } }],
    pieces: [...a.pieces, ...b.pieces],
    seams: ["left", "right"].flatMap((key, i) =>
      G.join({ id: `${id}.${key}`, a: a.ports[key]!, b: b.ports[i ? "left" : "right"]! }).seams!),
    limits: [...a.limits!, ...b.limits!],
    ports: { top: end("top"), bottom: end("bottom") },
  };
}
