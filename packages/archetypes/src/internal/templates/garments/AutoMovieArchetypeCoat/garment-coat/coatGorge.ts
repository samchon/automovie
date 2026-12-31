import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/**
 * The seam between a lapel and its collar on a chart whose neckline lies along `X`.
 *
 * The seam runs level on the front as the front lies before the lapel is turned. It
 * starts on the neckline at `gorge`, crosses the roll line at `roll` and ends at
 * `notch`. From there the lapel goes straight on to its `point` and the collar to its
 * `tip`, both by the length of the notch.
 *
 * The points read the figures `front.shoulderRise` and `front.neck` of the shirt's block.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the roll line, the
 *   level seam and the notch of its jacket
 */
export function coatGorge(props: {
  /** Put before the name of every point. */
  prefix?: string;
  /** Places on the neckline: the front's edge, the start of the seam and the shoulder. */
  edge: Coordinate;
  start: Coordinate;
  shoulder: Coordinate;
  /** Way from the front's edge to the shoulder along `X`. */
  way: 1 | -1;
  /** Signed edge on the front, supplied by the collar drawing. */
  lap: Coordinate;
  halfNeck: IAutoMovieGarmentDeclaration.Formula;
  torso: IAutoMovieGarmentDeclaration.Formula;
  standHeight: number;
  /** Width of the lapel from its roll line to its point. */
  lapel: number;
  notch: number;
}): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const { prefix = "", edge, start, shoulder, way, lap, halfNeck, torso, standHeight, lapel, notch } = props;
  const id = (name: string): string => prefix + name;
  /** A direction by its degrees above the neckline of the front, on the side of its edge. */
  const turn = (tip: boolean): Coordinate => ({
    at: way === 1 ? 180 : 0,
    ...(tip && { plus: { "gorge.angle": -way } }),
    of: [{ measure: "angle", from: id("break"), to: id("side"), times: -way }],
  });
  return [
    // The front's own neckline, whose slope the level seam meets.
    { type: "point", id: id("break"), x: lap, y: { at: 0, plus: { "front.neck": 1 } } },
    {
      type: "point",
      id: id("side"),
      x: typeof halfNeck === "number" ? halfNeck : { at: 0, plus: { halfNeck: 1 } },
      y: typeof torso === "number"
        ? { at: torso, plus: { "front.shoulderRise": 1 } }
        : { at: 0, plus: { torso: 1, "front.shoulderRise": 1 } },
    },
    { type: "point", id: id("gorge"), x: start, y: 0 },
    { type: "shift", id: id("level"), from: id("gorge"), degrees: turn(false), length: lapel },
    {
      type: "meet", id: id("roll"),
      a: [{ x: edge, y: 0 }, { x: shoulder, y: standHeight }],
      b: [id("gorge"), id("level")],
    },
    { type: "shift", id: id("notch"), from: id("roll"), degrees: turn(false), length: { at: 0, plus: { "gorge.length": 1 } } },
    { type: "shift", id: id("point"), from: id("roll"), degrees: turn(false), length: lapel },
    { type: "shift", id: id("tip"), from: id("notch"), degrees: turn(true), length: notch },
  ];
}

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;
