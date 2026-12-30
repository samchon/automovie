import type { AutoMovieArchetypeDrape as Cover } from "../../models/garment/AutoMovieArchetypeDrape";
import { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";

export function declareSling(
  { panel, straps, sites }: Cover.IParams,
): G.IBlock {
  const sheet: G.IBlock = G.panel(panel);
  const bands: G.IBlock[] = straps.map(G.strap);
  const ports: Record<string, G.IPort> = { ...sheet.ports };
  for (const band of bands)
    for (const [key, port] of Object.entries(band.ports))
      ports[`${band.pieces[0]!.id}.${key}`] = port;
  return {
    pieces: [panel, ...bands.flatMap((band) => band.pieces)],
    overlays: bands.flatMap((band) => band.overlays ?? []),
    limits: bands.flatMap((band) => band.limits ?? []),
    sites,
    ports,
  };
}
