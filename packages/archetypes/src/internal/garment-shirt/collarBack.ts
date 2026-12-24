import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;

/**
 * The back of a band round the neck, from shoulder to shoulder with the centre
 * back at the chart's origin and the right shoulder at positive `X`: the runs
 * `bottom.left` and `bottom.right`, both ends `left` and `right`, and `top`.
 *
 * It follows `Turtle` in `assets/garment_programs/collars.py` 130-176 of
 * maria-korosteleva/GarmentCode `d449629979` (MIT, Maria Korosteleva). Each side
 * has its own length, the unknowns `left.neckBack` and `right.neckBack`.
 */
export function collarBack(props: {
  id: string;
  height: number;
  /** Height of the bottom over the shoulder's tip before sewing. */
  level: Coordinate;
  allowance: number;
}): IAutoMovieGarmentDeclaration.IPiece {
  const { id, height, level, allowance } = props;
  const left: Coordinate = { at: 0, plus: { "left.neckBack": -1 } };
  const right: Coordinate = { at: 0, plus: { "right.neckBack": 1 } };
  return {
    id,
    grain: { x: 0, y: 1 },
    placement: {
      translation: { x: 0, y: level, z: GARMENT_STAND.collar.back },
      turn: { y: 180 },
      around: "neck",
    },
    runs: [
      { id: "bottom.left", from: { x: left, y: 0 }, allowance },
      { id: "bottom.right", from: { x: 0, y: 0 }, allowance },
      { id: "right", from: { x: right, y: 0 }, allowance },
      { id: "top", from: { x: right, y: height }, allowance, opening: "neck" },
      { id: "left", from: { x: left, y: height }, allowance },
    ],
  };
}
