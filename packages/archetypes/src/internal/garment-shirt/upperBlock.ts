import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";
import type { AutoMovieArchetypeShirt } from "../../models/garment/AutoMovieArchetypeShirt";

/** The mirrored right front walks back from its side seam to the facing. */
const PANELS: Readonly<Record<keyof AutoMovieArchetypeShirt.IQuarters, readonly string[]>> = {
  frontLeft: ["left.placket", "left.front"],
  frontRight: ["right.front", "right.placket"],
  backLeft: ["left.back"],
  backRight: ["right.back"],
};

/** Keep the same lower stitch lines for both length constraints and sewing. */
export function upperBlock<T extends Pick<AutoMovieArchetypeShirt.IDraft, "hemBand" | "hemFabric">>(
  params: T,
  declare: (cut: T, attached: boolean) => IAutoMovieGarmentDeclaration,
  { id, attachedWaist = false }: AutoMovieArchetypeShirt.IBlockOptions = {},
): AutoMovieArchetypeGarment.IBlock {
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
  const pieces: Map<string, IAutoMovieGarmentDeclaration.IPiece> = new Map(part.pieces.map((piece) => [piece.id, piece]));
  const ports: Record<string, AutoMovieArchetypeGarment.IPort> = {};
  for (const quarter of AutoMovieArchetypeGarment.QUARTERS) {
    const edges = PANELS[quarter].map((panel) =>
      AutoMovieArchetypeGarment.panel(pieces.get(`${panel}.hem`) ?? pieces.get(panel)!).ports[edge]!,
    );
    ports[`${edge}.${quarter}`] = {
      spans: edges.flatMap((port) => port.spans),
      runs: edges.flatMap((port) => port.runs),
    };
  }
  return id === undefined ? { ...part, ports } : AutoMovieArchetypeGarment.block({ id, part, ports });
}
