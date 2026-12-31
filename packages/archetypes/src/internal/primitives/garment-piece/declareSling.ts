import type { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { declarePanel } from "./declarePanel";
import { declareStrap } from "./declareStrap";

/** A sheet panel with shoulder straps and named sites. */
export function declareSling({
  panel,
  straps,
  sites,
}: AutoMovieArchetypeGarmentPiece.ISling): AutoMovieArchetypeGarmentPiece.IBlock {
  const sheet: AutoMovieArchetypeGarmentPiece.IBlock = declarePanel(panel);
  const bands: AutoMovieArchetypeGarmentPiece.IBlock[] = straps.map((strap) => declareStrap(strap));
  const ports: Record<string, AutoMovieArchetypeGarmentPiece.IPort> = { ...sheet.ports };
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
