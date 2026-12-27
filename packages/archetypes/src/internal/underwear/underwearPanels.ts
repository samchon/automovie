import type { IAutoMovieGarmentDeclaration as D } from "@automovie/interface";

import { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import type { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";
import type { IUnderwearPanels } from "./IUnderwearPanels";
import { UNDERWEAR_PANELS } from "./UNDERWEAR_PANELS";

/** Walk the rim in chart order, including the flank between front and back. */
export function underwearPanels(
  garment: keyof Underwear.ICuts,
  params: Underwear.IBlockDraft,
  options?: Underwear.IBlockOptions,
): G.IBlock {
  const part: IUnderwearPanels = UNDERWEAR_PANELS[garment](params);
  const band: boolean = garment === "bra";
  const opening: string = band ? "band" : "waist";
  const edge: string = band ? "rim" : "waist";
  const quarter = (...panels: string[]): G.IPort => ({
    runs: panels.map((piece) => ({ piece, run: edge })),
    spans: panels.map((panel) => ({ panel, edge, from: 0, to: 1 })),
  });
  const flank = (side: string): string[] => garment === "boxerBriefs"
    ? [`${side}.side`]
    : [];
  const suffix: string = band ? ".band" : "";
  const block: G.IBlock = {
    ...part,
    ports: {
      [`${opening}.frontLeft`]: quarter(...flank("left"), `left.front${suffix}`),
      [`${opening}.frontRight`]: quarter(`right.front${suffix}`, ...flank("right")),
      [`${opening}.backLeft`]: quarter(`left.back${suffix}`),
      [`${opening}.backRight`]: quarter(`right.back${suffix}`),
    },
    ...(options?.attachedWaist && {
      holds: [],
      pieces: part.pieces.map((piece): D.IPiece => ({
        ...piece,
        runs: piece.runs.map((run) => run.opening === opening ? { ...run, opening: undefined } : run),
      })),
    }),
  };
  return options?.id === undefined
    ? block
    : G.block({ id: options.id, part: block });
}
