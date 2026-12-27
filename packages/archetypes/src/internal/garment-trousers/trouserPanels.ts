import type { IAutoMovieGarmentDeclaration as D } from "@automovie/interface";

import { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import type { AutoMovieArchetypeTrousers as Trousers } from "../../models/garment/AutoMovieArchetypeTrousers";
import { declareTrousers } from "./declareTrousers";

/** A mirror reverses the order of the two runs beside a dart. */
export function trouserPanels(
  params: Trousers.IParams,
  options?: Trousers.IBlockOptions,
): G.IBlock {
  const { type: _type, location: _location, id: _id, name: _name,
    density: _density, fabric: _fabric, spacing: _spacing, ...part } =
    declareTrousers(undefined, params, options);
  const waist = (panel: D.IPiece): G.IPort => {
    const runs: D.IRunName[] = panel.runs
      .filter(({ id }) => id.startsWith("waistband"))
      .map(({ id }) => ({ piece: panel.id, run: id }));
    if (panel.mirror) runs.reverse();
    return {
      runs,
      spans: runs.map(({ piece, run }) => ({
        panel: piece,
        edge: run,
        from: 0,
        to: 1,
      })),
    };
  };
  const [leftFront, leftBack, rightFront, rightBack] = part.pieces;
  const block: G.IBlock = {
    ...part,
    ports: {
      "waist.frontLeft": waist(leftFront!),
      "waist.frontRight": waist(rightFront!),
      "waist.backLeft": waist(leftBack!),
      "waist.backRight": waist(rightBack!),
    },
  };
  return options?.id === undefined
    ? block
    : G.block({ id: options.id, part: block });
}
