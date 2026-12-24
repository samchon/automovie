import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";

/**
 * The leaf of a shirt collar, seen from behind with the centre back of its seam at the
 * chart's origin. The seam falls toward both ends, so the free edge is the longer one and
 * goes round the band once the leaf is turned down. Each side reaches as far as the
 * unknown `<side>.leaf`. Its ends meet at the centre front, without the source's gap.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/simon/src/collar.mjs`
 *   24-86: the outline.
 */
export function shirtLeaf(props: {
  /** The outline's shares. */
  shape: Shirt.ILeaf;
  /** Width at the centre back. */
  width: number;
  allowance: number;
  segments: number;
}): Pick<IAutoMovieGarmentDeclaration.IPiece, "id" | "grain" | "points" | "runs"> {
  const { shape, width, allowance, segments } = props;
  const origin = { x: 0, y: 0 };
  const share = (
    side: "left" | "right",
    part: number,
  ): IAutoMovieGarmentDeclaration.Coordinate =>
    ({ at: 0, plus: { [`${side}.leaf`]: side === "left" ? -part : part } });
  const curve = { allowance, segments };
  const edge = { ...curve, opening: "neck" };
  return {
    id: "leaf",
    grain: { x: 0, y: 1 },
    points: (["left", "right"] as const).flatMap(
      (side): IAutoMovieGarmentDeclaration.Construction[] => {
        const turn = (degrees: number): number =>
          side === "left" ? 180 - degrees : degrees;
        return [
          {
            type: "point",
            id: `${side}.end`,
            x: share(side, 1),
            y: { at: 0, plus: { [`${side}.leaf`]: -shape.bend } },
          },
          {
            type: "point",
            id: `${side}.handle`,
            x: share(side, shape.handle),
            y: 0,
          },
          {
            type: "point",
            id: `${side}.hinge`,
            x: share(side, shape.hinge),
            y: width,
          },
          {
            type: "point",
            id: `${side}.roll`,
            x: share(side, shape.hinge + shape.roll),
            y: width,
          },
          {
            type: "shift",
            id: `${side}.flare`,
            from: `${side}.hinge`,
            degrees: turn(shape.flare),
            length: width,
          },
          {
            type: "shift",
            id: `${side}.lean`,
            from: `${side}.end`,
            degrees: turn(shape.angle),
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
