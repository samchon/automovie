import type { IAutoMovieGarmentDeclaration as D } from "@automovie/interface";

import { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import type { AutoMovieArchetypeSkirt as Skirt } from "../../models/garment/AutoMovieArchetypeSkirt";
import { declareSkirt } from "./declareSkirt";

/** Follow each panel's stitch loop, skipping the cloth taken up by a dart. */
export function skirtPanels(
  input: Skirt.IBlockDraft,
  options?: Skirt.IBlockOptions,
): G.IBlock {
  const { type: _type, location: _location, id: _id, name: _name,
    density: _density, fabric: _fabric, spacing: _spacing, ...part } =
    declareSkirt(undefined, input, [], [], options);
  const waist = (panel: D.IPiece, side: string): G.IPort => {
    const runs: D.IRunName[] = panel.runs
      .filter(({ id }) => id === `waist.${side}` || id.startsWith(`waist.${side}.`))
      .map(({ id, when }) => ({ piece: panel.id, run: id, when }));
    return {
      runs,
      spans: runs.map(({ piece, run, when }) => ({
        panel: piece,
        edge: run,
        from: 0,
        to: 1,
        when,
      })),
    };
  };
  const [front, back] = part.pieces;
  const block: G.IBlock = {
    ...part,
    ports: {
      "waist.frontLeft": waist(front!, "left"),
      "waist.frontRight": waist(front!, "right"),
      "waist.backLeft": waist(back!, "left"),
      "waist.backRight": waist(back!, "right"),
    },
  };
  return options?.id === undefined
    ? block
    : G.block({ id: options.id, part: block });
}
