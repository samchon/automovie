import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { sectionArc } from "../garment-pattern/sectionArc";
import { sideLevels } from "./sideLevels";

type Formula = IAutoMovieGarmentDeclaration.Formula;
type Figure = IAutoMovieGarmentDeclaration.IFigure;

const FACES = ["front", "back"] as const;

/**
 * State one side's widths, each from its centre line, where every level moves
 * both faces by half the difference of their runs from the chest, so that the
 * side seams are equal:
 *
 * - `<side>.chest.<face>` and `<side>.hem.<face>`: the finished widths.
 * - `<side>.level<i>.height` and `<side>.level<i>.<face>`: the height of each stated level
 *   and the finished widths there, so that each has its own ease.
 * - `<side>.level<i>.lean`: how far the side seam runs out there per metre down. It is the
 *   lesser of the slopes to both neighbours, and none where the side turns back, so the
 *   curve never leaves the widths between which it runs.
 *
 * The cloth hangs from the lowest level over what lies below it, so the hem is never
 * narrower than that level. The figures read `underarm`, which `declareShirt` states
 * before them.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/simon/src/front.mjs`
 *   64-69: the hem no narrower than the waist, its one level.
 */
export function shirtWidths(
  params: Shirt.IParams,
  side: "left" | "right",
): readonly Figure[] {
  const quarter = {
    front: side === "left" ? "frontLeft" : "frontRight",
    back: side === "left" ? "backLeft" : "backRight",
  } as const;
  const eased = (
    arcs: Shirt.IParams["chest"],
    ease: Shirt.IQuarters,
    face: "front" | "back",
  ): Formula => ({
    type: "sum",
    values: [sectionArc(arcs, quarter[face]), ease[quarter[face]]],
  });
  // What both faces have over the chest together, halved.
  const run = (arcs: Shirt.IParams["chest"], ease: Shirt.IQuarters): Formula => ({
    type: "product",
    values: [
      0.5,
      {
        type: "sum",
        values: FACES.flatMap((face): Formula[] => [
          eased(arcs, ease, face),
          { type: "product", values: [-1, `${side}.chest.${face}`] },
        ]),
      },
    ],
  });
  const widths = (level: string): Figure[] => FACES.map((face) => ({
    id: `${side}.${level}.${face}`,
    value: { type: "sum", values: [`${side}.chest.${face}`, `${side}.${level}.out`] },
  }));
  const levels = sideLevels(params);
  const outs: readonly Formula[] = [0, ...levels.map(({ id }) => `${side}.${id}.out`), `${side}.hem.out`];
  // How far the side runs out per metre from one place of `outs` down to the next.
  const slope = (from: number, height: number): Formula => ({
    type: "product",
    values: [1 / height, { type: "sum", values: [outs[from + 1]!, { type: "product", values: [-1, outs[from]!] }] }],
  });
  return [
    ...FACES.map((face) => ({
      id: `${side}.chest.${face}`,
      value: eased(params.chest, params.chestEase, face),
    })),
    { id: `${side}.hip.out`, value: run(params.hip, params.hipEase) },
    ...params.levels.flatMap(({ drop, arcs, ease }, i): Figure[] => [
      {
        id: `${side}.level${i}.height`,
        value: { type: "sum", values: ["underarm", { type: "product", values: [-1, drop] }] },
      },
      { id: `${side}.level${i}.out`, value: run(arcs, ease) },
      ...widths(`level${i}`),
    ]),
    {
      id: `${side}.hem.out`,
      value: levels.length
        ? { type: "most", values: [`${side}.hip.out`, `${side}.${levels.at(-1)!.id}.out`] }
        : `${side}.hip.out`,
    },
    ...widths("hem"),
    ...levels.map(({ id, above, below }, i): Figure => {
      const values: readonly Formula[] = [slope(i, above), slope(i + 1, below)];
      return {
        id: `${side}.${id}.lean`,
        value: {
          type: "sum",
          values: [
            { type: "most", values: [0, { type: "least", values }] },
            { type: "least", values: [0, { type: "most", values }] },
          ],
        },
      };
    }),
  ];
}
