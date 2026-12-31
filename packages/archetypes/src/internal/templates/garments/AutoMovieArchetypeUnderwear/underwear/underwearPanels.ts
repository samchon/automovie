import { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear } from "../../../../../templates/garments/AutoMovieArchetypeUnderwear";
import type { IUnderwearPanels } from "./IUnderwearPanels";
import { UNDERWEAR_PANELS } from "./UNDERWEAR_PANELS";

/** Walk the rim in chart order, including the flank between front and back. */
export function underwearPanels(
  garment: keyof AutoMovieArchetypeUnderwear.ICuts,
  params: AutoMovieArchetypeUnderwear.IBlockDraft,
  options?: AutoMovieArchetypeUnderwear.IBlockOptions,
): AutoMovieArchetypeGarmentPiece.IBlock {
  const part: IUnderwearPanels = UNDERWEAR_PANELS[garment](params);
  const band: boolean = garment === "bra";
  const opening: string = band ? "band" : "waist";
  const edge: string = band ? "rim" : "waist";
  const pieces: Map<string, IAutoMovieGarmentDeclaration.IPiece> = new Map(part.pieces.map((piece) => [piece.id, piece]));
  const quarter = (...panels: string[]): AutoMovieArchetypeGarmentPiece.IPort => {
    const edges = panels.map((id) => AutoMovieArchetypeGarmentPiece.panel(pieces.get(id)!).ports[edge]!);
    return {
      runs: edges.flatMap((port) => port.runs),
      spans: edges.flatMap((port) => port.spans),
    };
  };
  const flank = (side: string): string[] => garment === "boxerBriefs"
    ? [`${side}.side`]
    : [];
  const suffix: string = band ? ".band" : "";
  const block: AutoMovieArchetypeGarmentPiece.IBlock = {
    ...part,
    ports: {
      [`${opening}.frontLeft`]: quarter(...flank("left"), `left.front${suffix}`),
      [`${opening}.frontRight`]: quarter(`right.front${suffix}`, ...flank("right")),
      [`${opening}.backLeft`]: quarter(`left.back${suffix}`),
      [`${opening}.backRight`]: quarter(`right.back${suffix}`),
    },
    ...(options?.attachedWaist && {
      holds: [],
      pieces: part.pieces.map((piece): IAutoMovieGarmentDeclaration.IPiece => ({
        ...piece,
        runs: piece.runs.map((run) => run.opening === opening ? { ...run, opening: undefined } : run),
      })),
    }),
  };
  return options?.id === undefined
    ? block
    : AutoMovieArchetypeGarmentPiece.block({ id: options.id, part: block });
}
