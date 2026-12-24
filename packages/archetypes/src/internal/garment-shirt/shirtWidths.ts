import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { sectionArc } from "../garment-pattern/sectionArc";

type Formula = IAutoMovieGarmentDeclaration.Formula;
type Figure = IAutoMovieGarmentDeclaration.IFigure;

const FACES = ["front", "back"] as const;

/**
 * State one side's widths, each from its centre line, where every level moves
 * both faces by half the difference of their runs from the chest, so that the
 * side seams are equal:
 *
 * - `<side>.chest.<face>` and `<side>.hem.<face>`: the finished widths.
 * - With levels, `<side>.waist.<face>`, `<side>.waist.height` and
 *   `<side>.waist.out`: the narrowest level between the chest and the hem, its
 *   height and how far it runs out from the chest, refusing conflicting heights on a tie.
 * - `<side>.level<i>.height`, `.apart` and `.width`: each level's height, how
 *   far that is from the narrowest one's, and its two eased arcs together with
 *   what the front laps past its centre.
 *
 * The hem is never narrower than the waist. The figures read `underarm`, which
 * `declareShirt` states before them.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/simon/src/front.mjs`
 *   64-69: the hem no narrower than the waist.
 */
export function shirtWidths(
  params: Shirt.IParams,
  side: "left" | "right",
  lap: number = 0,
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
  const levels = params.levels.map(({ drop, arcs, ease }, i) => ({
    id: `${side}.level${i}`,
    drop,
    arcs,
    ease,
  }));
  // @todo Waits for the engine to cut a side that is at least as wide as every level asks.
  //   Then each level states its width alone, and no level is chosen here.
  const narrowest = (value: "out" | "height"): Formula => ({
    type: "leastBy",
    values: levels.map(({ id }) => ({
      by: `${id}.out`,
      value: `${id}.${value}`,
    })),
  });
  const widened = (out: string, face: "front" | "back"): Formula => ({
    type: "sum",
    values: [`${side}.chest.${face}`, out],
  });
  return [
    ...FACES.map((face) => ({
      id: `${side}.chest.${face}`,
      value: eased(params.chest, params.chestEase, face),
    })),
    { id: `${side}.hip.out`, value: run(params.hip, params.hipEase) },
    ...levels.flatMap(({ id, drop, arcs, ease }): Figure[] => [
      { id: `${id}.height`, value: { type: "sum", values: ["underarm", { type: "product", values: [-1, drop] }] } },
      { id: `${id}.out`, value: run(arcs, ease) },
      {
        id: `${id}.width`,
        value: { type: "sum", values: [lap, ...FACES.map((face) => eased(arcs, ease, face))] },
      },
    ]),
    ...(levels.length
      ? [
          { id: `${side}.waist.out`, value: narrowest("out") },
          { id: `${side}.waist.height`, value: narrowest("height") },
          ...FACES.map((face) => ({
            id: `${side}.waist.${face}`,
            value: widened(`${side}.waist.out`, face),
          })),
          ...levels.map(({ id }): Figure => ({
            id: `${id}.apart`,
            value: {
              type: "most", values: [
                {
                  type: "sum", values: [`${id}.height`, { type: "product", values: [-1, `${side}.waist.height`] }],
                },
                {
                  type: "sum", values: [`${side}.waist.height`, { type: "product", values: [-1, `${id}.height`] }],
                },
              ],
            },
          })),
        ]
      : []),
    {
      id: `${side}.hem.out`,
      value: levels.length
        ? { type: "most", values: [`${side}.hip.out`, `${side}.waist.out`] }
        : `${side}.hip.out`,
    },
    ...FACES.map((face) => ({
      id: `${side}.hem.${face}`,
      value: widened(`${side}.hem.out`, face),
    })),
  ];
}
