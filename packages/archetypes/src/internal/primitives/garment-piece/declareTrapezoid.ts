import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentDart } from "../../../primitives/garment/AutoMovieArchetypeGarmentDart";
import { AutoMovieArchetypeGarmentChart } from "../../../primitives/garment/AutoMovieArchetypeGarmentChart";
import { garmentLimits } from "./garmentLimits";
import { share } from "./share";

/**
 * One unsewn trapezoid block centred on its grain, with the hem along `X`
 * and the waist above it, and at most one centred dart.
 *
 * The block states its hem and its cut waist, the eased waist with the dart's
 * intake, as figures the compiler computes before it places the corners.
 */
export function declareTrapezoid(block: AutoMovieArchetypeGarmentPiece.ITrapezoid): AutoMovieArchetypeGarmentPiece.IBlock {
  const { id, grain, length, allowance, dart } = block;
  const hem = `${id}.hem`;
  const width = `${id}.width`;
  const figures: IAutoMovieGarmentDeclaration.IFigure[] = [
    { id: `${id}.waist`, value: block.waist },
    { id: hem, value: block.hem },
    {
      id: `${id}.easeFloor`,
      value: { type: "product", values: [-1, `${id}.waist`] },
    },
    {
      id: width,
      value: {
        type: "sum",
        values: [
          `${id}.waist`,
          block.ease,
          ...(dart === undefined ? [] : [dart.intake]),
        ],
      },
    },
  ];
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
  const part = dart === undefined
    ? AutoMovieArchetypeGarmentChart.panel(piece)
    : AutoMovieArchetypeGarmentDart.dart({
        piece,
        run: "waist",
        at: share(width, 0.5),
        intake: dart.intake,
        depth: dart.depth,
      });
  return {
    ...part,
    figures,
    limits: [
      {
        path: `${id}.waist`,
        value: typeof block.waist === "number" ? block.waist : share(`${id}.waist`, 1),
        above: 0,
        reason: "a block has a positive waist arc",
      },
      ...garmentLimits(id, block, ["allowance"], {
        minimum: 0,
        reason: "the cut encloses the stitch line",
      }),
      ...garmentLimits(id, block, ["hem", "length"], {
        above: 0,
        reason: "a block has a positive measure",
      }),
      {
        path: `${id}.ease`,
        value: block.ease,
        above: `${id}.easeFloor`,
        reason: "the eased waist stays positive",
      },
      ...(block.dart === undefined
        ? []
        : [
            {
              path: `${id}.dart.intake`,
              value: block.dart.intake,
              above: 0,
              reason: "a dart takes up cloth",
            },
            {
              path: `${id}.dart.depth`,
              value: block.dart.depth,
              above: 0,
              below: block.length,
              reason: "a dart ends inside its block",
            },
          ]),
    ],
  };
}
