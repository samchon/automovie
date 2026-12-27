import type { IAutoMovieGarmentDeclaration as D } from "@automovie/interface";

import { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";

/** The mirrored right front walks back from its side seam to the facing. */
const PANELS: Readonly<Record<keyof Shirt.IQuarters, readonly string[]>> = {
  frontLeft: ["left.placket", "left.front"],
  frontRight: ["right.front", "right.placket"],
  backLeft: ["left.back"],
  backRight: ["right.back"],
};

/** Keep the same lower stitch lines for both length constraints and sewing. */
export function upperBlock<T extends Pick<Shirt.IDraft, "hemBand" | "hemFabric">>(
  params: T,
  declare: (cut: T, attached: boolean) => D,
  { id, attachedWaist = false }: Shirt.IBlockOptions = {},
): G.IBlock {
  // Every side level and pocket refers to the actual end of the torso.
  const cut: T = attachedWaist
    ? { ...params, hemBand: undefined, hemFabric: undefined }
    : params;
  const {
    type: _type, location: _location, id: _id, name: _name,
    density: _density, fabric: _fabric, spacing: _spacing, ...part
  } = declare(cut, attachedWaist);
  const edge: string = attachedWaist ? "waist" : "hem";
  // An open facing reaches the hem even when the other panels have separate bands.
  const pieces: Set<string> = new Set(part.pieces.map((piece) => piece.id));
  const ports: Record<string, G.IPort> = {};
  for (const quarter of G.QUARTERS) {
    const panels: string[] = PANELS[quarter].map((panel) =>
      pieces.has(`${panel}.hem`) ? `${panel}.hem` : panel,
    );
    ports[`${edge}.${quarter}`] = {
      spans: panels.map((panel) => ({ panel, edge, from: 0, to: 1 })),
      runs: panels.map((piece) => ({ piece, run: edge })),
    };
  }
  return id === undefined ? { ...part, ports } : G.block({ id, part, ports });
}
