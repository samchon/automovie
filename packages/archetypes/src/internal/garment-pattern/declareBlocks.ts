import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePattern } from "../../garment/AutoMovieArchetypePattern";
import { garmentLimits } from "./garmentLimits";

/**
 * Unsewn blocks, each a trapezoid centred on its grain with the hem along `X`
 * and the waist above it, and at most one centred dart.
 */
export function declareBlocks(
  blocks: readonly AutoMovieArchetypePattern.IBlock[],
): IAutoMovieGarmentDeclaration {
  return {
    name: "blocks",
    density: null,
    seams: [],
    pieces: blocks.map((block) => {
      const { id, grain, hem, length, allowance, dart } = block;
      const width: number = block.waist + block.ease + (dart?.intake ?? 0);
      return {
        id,
        grain,
        runs: [
          { id: "hem", from: { x: -hem / 2, y: 0 }, opening: "hem", allowance },
          { id: "right", from: { x: hem / 2, y: 0 }, allowance },
          {
            id: "waist",
            from: { x: width / 2, y: length },
            opening: "waist",
            allowance,
          },
          { id: "left", from: { x: -width / 2, y: length }, allowance },
        ],
        darts:
          dart === undefined
            ? []
            : [
                {
                  run: "waist",
                  at: width / 2,
                  intake: dart.intake,
                  depth: dart.depth,
                },
              ],
      };
    }),
    limits: blocks.flatMap((block) => [
      ...garmentLimits(block.id, block, ["waist", "hem", "length"], {
        above: 0,
        reason: "a block has a positive measure",
      }),
      {
        path: `${block.id}.ease`,
        value: block.waist + block.ease,
        above: 0,
        reason: "the eased waist stays positive",
      },
      ...(block.dart === undefined
        ? []
        : [
            {
              path: `${block.id}.dart.intake`,
              value: block.dart.intake,
              above: 0,
              reason: "a dart takes up cloth",
            },
            {
              path: `${block.id}.dart.depth`,
              value: block.dart.depth,
              above: 0,
              below: block.length,
              reason: "a dart ends inside its block",
            },
          ]),
    ]),
  };
}
