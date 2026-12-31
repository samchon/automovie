import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";

/**
 * The leaf of a shirt collar, seen from behind with the centre back of its seam at the
 * chart's origin. The seam falls toward both ends, so the free edge is the longer one and
 * goes round the band once the leaf is turned down. Each side reaches as far as the
 * unknown `<side>.leaf`. Its ends meet at the centre front, without the source's gap.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the outline of its
 *   shirt's collar
 */
export function shirtLeaf(props: {
  /** The outline's shares. */
  shape: AutoMovieArchetypeShirt.ILeaf;
  /** Width at the centre back. */
  width: number;
  allowance: number;
  segments: number;
}): Pick<IAutoMovieGarmentDeclaration.IPiece, "id" | "grain" | "points" | "runs"> {
  const { shape, width, allowance, segments } = props;
  const origin = { x: 0, y: 0 };
  const share = (
    side: "left" | "right",
    part: IAutoMovieGarmentDeclaration.Amount,
  ): IAutoMovieGarmentDeclaration.Coordinate =>
    ({ at: 0, plus: { [`${side}.leaf`]: part } });
  const curve = { allowance, segments };
  const edge = { ...curve, opening: "neck" };
  return {
    id: "leaf",
    grain: { x: 0, y: 1 },
    points: (["left", "right"] as const).flatMap(
      (side): IAutoMovieGarmentDeclaration.Construction[] => {
        const turn = (angle: string): IAutoMovieGarmentDeclaration.Coordinate => ({
          at: side === "left" ? 180 : 0,
          plus: { [angle]: side === "left" ? -1 : 1 },
        });
        return [
          {
            type: "point",
            id: `${side}.end`,
            x: share(side, side === "left" ? -1 : 1),
            y: { at: 0, plus: { [`${side}.leaf`]: "collar.bend" } },
          },
          {
            type: "point",
            id: `${side}.handle`,
            x: share(side, side === "left" ? "collar.leftHandle" : shape.handle),
            y: 0,
          },
          {
            type: "point",
            id: `${side}.hinge`,
            x: share(side, side === "left" ? "collar.leftHinge" : shape.hinge),
            y: width,
          },
          {
            type: "point",
            id: `${side}.roll`,
            x: {
              at: 0,
              of: [
                { measure: "x", from: origin, to: `${side}.hinge`, times: 1 },
                { measure: "x", from: origin, to: `${side}.end`, times: shape.roll },
              ],
            },
            y: width,
          },
          {
            type: "shift",
            id: `${side}.flare`,
            from: `${side}.hinge`,
            degrees: turn("collar.flare"),
            length: width,
          },
          {
            type: "shift",
            id: `${side}.lean`,
            from: `${side}.end`,
            degrees: turn("collar.angle"),
            length: width,
          },
          {
            type: "meet",
            id: `${side}.tip`,
            a: [`${side}.hinge`, `${side}.flare`],
            b: [`${side}.end`, `${side}.lean`],
          },
        ];
      },
    ),
    runs: [
      {
        id: "bottom.left",
        from: "left.end",
        bend: ["left.end", "left.handle"],
        ...curve,
      },
      {
        id: "bottom.right",
        from: origin,
        bend: ["right.handle", "right.end"],
        ...curve,
      },
      { id: "right", from: "right.end", allowance, opening: "neck" },
      {
        id: "top.right",
        from: "right.tip",
        bend: ["right.tip", "right.roll"],
        ...edge,
      },
      { id: "top", from: "right.hinge", allowance, opening: "neck" },
      {
        id: "top.left",
        from: "left.hinge",
        bend: ["left.roll", "left.tip"],
        ...edge,
      },
      { id: "left", from: "left.tip", allowance, opening: "neck" },
    ],
  };
}
