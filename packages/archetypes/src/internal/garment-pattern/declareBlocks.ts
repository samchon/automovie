import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";
import type { AutoMovieArchetypePattern } from "../../models/garment/AutoMovieArchetypePattern";
import { garmentLimits } from "./garmentLimits";

/**
 * Unsewn blocks, each a trapezoid centred on its grain with the hem along `X`
 * and the waist above it, and at most one centred dart.
 *
 * Each block states its hem and its cut waist, the eased waist with the dart's
 * intake, as figures the compiler computes before it places the corners.
 */
export function declareBlocks(
  location: IAutoMovieCompilerLocation | undefined,
  blocks: readonly AutoMovieArchetypePattern.IBlock[],
): IAutoMovieGarmentDeclaration {
  return AutoMovieArchetypeGarment.draft(location, {
    id: "blocks",
    name: "blocks",
    density: null,
    figures: blocks.flatMap((
      { id, hem, waist, ease, dart },
    ): IAutoMovieGarmentDeclaration.IFigure[] => [
      { id: `${id}.waist`, value: waist },
      { id: `${id}.hem`, value: hem },
      { id: `${id}.easeFloor`, value: { type: "product", values: [-1, `${id}.waist`] } },
      {
        id: `${id}.width`,
        value: {
          type: "sum", values: [`${id}.waist`, ease, ...(dart === undefined ? [] : [dart.intake])],
        },
      },
    ]),
    parts: blocks.map((block) => {
      const { id, grain, length, allowance, dart } = block;
      const hem = `${id}.hem`;
      const width = `${id}.width`;
      const piece: IAutoMovieGarmentDeclaration.IPiece = {
        id,
        grain,
        runs: [
          {
            id: "hem",
            from: { x: share(hem, -0.5), y: 0 },
            opening: "hem",
            allowance,
          },
          { id: "right", from: { x: share(hem, 0.5), y: 0 }, opening: "right", allowance },
          {
            id: "waist",
            from: { x: share(width, 0.5), y: length },
            opening: "waist",
            allowance,
          },
          { id: "left", from: { x: share(width, -0.5), y: length }, opening: "left", allowance },
        ],
      };
      return dart === undefined
        ? AutoMovieArchetypeGarment.panel(piece)
        : AutoMovieArchetypeGarment.dart({ piece, run: "waist", at: share(width, 0.5), intake: dart.intake, depth: dart.depth });
    }),
    limits: blocks.flatMap((block) => [
      {
        path: `${block.id}.waist`,
        value: typeof block.waist === "number"
          ? block.waist
          : share(`${block.id}.waist`, 1),
        above: 0,
        reason: "a block has a positive waist arc",
      },
      ...garmentLimits(block.id, block, ["allowance"], {
        minimum: 0,
        reason: "the cut encloses the stitch line",
      }),
      ...garmentLimits(block.id, block, ["hem", "length"], {
        above: 0,
        reason: "a block has a positive measure",
      }),
      {
        path: `${block.id}.ease`,
        value: block.ease,
        above: `${block.id}.easeFloor`,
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
  });
}

/** A share of a declared figure, as a coordinate. */
function share(
  figure: string,
  times: number,
): IAutoMovieGarmentDeclaration.Coordinate {
  return { at: 0, plus: { [figure]: times } };
}
