import type { AutoMovieArchetypeDrape as Cover } from "../../models/garment/AutoMovieArchetypeDrape";
import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import { declarePanel } from "../garment-assembly/declarePanel";
import { declareStrap } from "../garment-assembly/declareStrap";

export function declareSling(
  { panel, straps, sites }: Cover.IParams,
): G.IBlock {
  const sheet: G.IBlock = declarePanel(panel);
  const bands: G.IBlock[] = straps.map(declareStrap);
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
