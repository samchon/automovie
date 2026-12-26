import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePlyoBox } from "../../models/gym/AutoMovieArchetypePlyoBox";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { PLYO_BOX_UNITS } from "./PLYO_BOX_UNITS";
import { declarePlyoBox } from "./declarePlyoBox";

/**
 * Estimated thickness of the boards whose author states none, metres.
 *
 * @reference [Rogue Flat Pack Games Box](https://www.roguefitness.com/rogue-flat-pack-games-box):
 *   3/4 inch plywood wall thickness as given by a buyer's review on the page.
 */
const BOARD: number = 0.75 * 0.0254;

/** Declare a plyometric box. */
export function createPlyoBoxArchetype(
  params: AutoMovieArchetypePlyoBox.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePlyoBox.Affordance,
  AutoMovieArchetypePlyoBox.Dimension
> {
  const { height, width, depth, mass, board = BOARD } = params;
  return declarePlyoBox(
    {
      family: "plyoBox",
      units: PLYO_BOX_UNITS,
      seed,
      fixed: { height, width, depth, mass, board },
      limits: authoredLimits(PLYO_BOX_UNITS, {
        width: "The box has a width.",
        height: "The box has a height to jump to.",
        depth: "The box has a depth.",
        mass: "The box has a weight.",
        board: "The box is built of boards.",
      }),
      constraints: [
        {
          terms: { board: 2, width: -1 },
          maximum: 0,
          reason: "The boards leave the box hollow.",
        },
        {
          terms: { board: 2, depth: -1 },
          maximum: 0,
          reason: "The boards leave the box hollow.",
        },
        {
          terms: { board: 2, height: -1 },
          maximum: 0,
          reason: "The boards leave the box hollow.",
        },
      ],
    },
    params,
  );
}
