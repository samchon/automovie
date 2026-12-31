import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";

/**
 * The cap of a sleeve cut in two along its centre line, `X = 0`, from the
 * underarm at `Y = 0` up to the `crown` on that line. The half's own side lies
 * at positive `X`.
 *
 * The fitted unknown is the cap's height itself, in metres, so that every point
 * takes constant shares of the girth and the height.
 *
 * @param cap The block's shares, by which it is drawn.
 * @param girth The figure of the sleeve's finished girth at the upper arm
 *   before the cap is fitted.
 * @param tall The unknown height of the cap.
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the steps of its body
 *   block. It draws both halves as one piece and scales the cap's height by a factor until
 *   it fits the armhole; the height here is that factor times the block's share of the
 *   girth
 */
export function shirtCap(
  cap: AutoMovieArchetypeShirt.ICap,
  girth: string,
  tall: string,
  face: "front" | "back",
): {
  points: readonly Construction[];
  runs: readonly Pick<
    IAutoMovieGarmentDeclaration.IRun,
    "id" | "from" | "bend" | "along"
  >[];
} {
  const { pitch, quadrants } = cap;
  const sign: number = face === "front" ? 1 : -1;
  const turn = (direction: number): number => direction === sign ? 90 : -90;
  const point = (id: string, x: Coordinate, y: Coordinate): Construction => ({
    type: "point",
    id,
    x,
    y,
  });
  // A constant share of the girth.
  const around = (share: number): Coordinate => ({
    at: 0,
    plus: { [girth]: share },
  });
  // 38-45.
  const out = (side: 1 | -1, share: number): Coordinate => ({
    at: 0,
    of: [{
      measure: "x",
      from: side === sign ? { x: 0, y: 0 } : "capHalf",
      to: side === sign ? "capHalf" : { x: 0, y: 0 },
      times: share,
    }],
  });
  // 29-36.
  const rise = (share: number): Coordinate => ({
    at: 0,
    plus: { [tall]: share },
  });
  // 126-132. The centre line cuts the third curve.
  const over: IAutoMovieGarmentDeclaration.ICurve = {
    from: "quadrant2",
    bend: ["quadrant2.after", "quadrant3.before"],
    to: "quadrant3",
  };
  const points: readonly Construction[] = [
    point("capHalf", { at: 0, plus: { [girth]: "cap.fixed", [tall]: "cap.adjusted" } }, 0),
    point("top", 0, rise(1)),
    point("front.underarm", out(1, 1), 0),
    point("back.underarm", out(-1, 1), 0),
    // 55-65.
    point("front.pitch", out(1, pitch.front.x), rise(pitch.front.y)),
    point("back.pitch", out(-1, pitch.back.x), rise(pitch.back.y)),
    // 67-123. Each quadrant lies beside the middle of its chord from a pitch,
    // and its handles lie along that chord, square to the way back to it.
    ...(
      [
        ["front", "front.underarm", 1, -1],
        ["front", "top", 1, 1],
        ["back", "top", -1, 1],
        ["back", "back.underarm", -1, -1],
      ] as const
    ).flatMap(([own, end, aside, along], i): Construction[] => {
      const { offset, before, after } = quadrants[i]!;
      const id: string = `quadrant${i + 1}`;
      const handle = (
        name: "before" | "after",
        length: number,
        degrees: number,
      ): Construction[] => [
        {
          type: "toward",
          id: `${id}.${name}Aim`,
          from: id,
          to: `${id}.base`,
          length: around(length),
        },
        {
          type: "rotate",
          id: `${id}.${name}`,
          point: `${id}.${name}Aim`,
          about: id,
          degrees,
        },
      ];
      return [
        {
          type: "toward",
          id: `${id}.base`,
          from: `${own}.pitch`,
          to: end,
          fraction: 1 / 2,
        },
        {
          type: "toward",
          id: `${id}.aim`,
          from: `${id}.base`,
          to: `${own}.pitch`,
          length: around(offset),
        },
        {
          type: "rotate",
          id,
          point: `${id}.aim`,
          about: `${id}.base`,
          degrees: turn(aside),
        },
        ...handle("before", before, turn(along)),
        ...handle("after", after, turn(-along)),
      ];
    }),
    { type: "cross", id: "crown", curve: over, x: 0 },
  ];
  return {
    points,
    runs:
      face === "front"
        ? [
            {
              id: "cap",
              from: "front.underarm",
              bend: ["front.underarm", "quadrant1.before"],
            },
            {
              id: "cap.pitch",
              from: "quadrant1",
              bend: ["quadrant1.after", "quadrant2.before"],
            },
            { id: "cap.crown", from: "quadrant2", along: over },
          ]
        : [
            {
              id: "cap",
              from: "back.underarm",
              bend: ["back.underarm", "quadrant4.after"],
            },
            {
              id: "cap.pitch",
              from: "quadrant4",
              bend: ["quadrant4.before", "quadrant3.after"],
            },
            { id: "cap.crown", from: "quadrant3", along: over },
          ],
  };
}
type Construction = IAutoMovieGarmentDeclaration.Construction;

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;
