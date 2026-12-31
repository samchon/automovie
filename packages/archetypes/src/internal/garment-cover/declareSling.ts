import type { AutoMovieArchetypeDrape } from "../../models/garment/AutoMovieArchetypeDrape";
import { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";

export function declareSling(
  { panel, straps, sites }: AutoMovieArchetypeDrape.IParams,
): AutoMovieArchetypeGarment.IBlock {
  const sheet: AutoMovieArchetypeGarment.IBlock = AutoMovieArchetypeGarment.panel(panel);
  const bands: AutoMovieArchetypeGarment.IBlock[] = straps.map(AutoMovieArchetypeGarment.strap);
  const ports: Record<string, AutoMovieArchetypeGarment.IPort> = { ...sheet.ports };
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
