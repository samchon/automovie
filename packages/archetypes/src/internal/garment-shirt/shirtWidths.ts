import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";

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
 *   height and how far it runs out from the chest, the earlier of equal ones.
 * - `<side>.level<i>.height`, `.apart` and `.width`: each level's height, how
 *   far that is from the narrowest one's, and its two eased arcs together.
 *
 * The hem is never narrower than the waist, as `designs/simon/src/front.mjs`
 * 64-69 of freesewing/freesewing `8a8de5a271` (MIT, Joost De Cock) keeps it.
 * The figures read `underarm`, which `declareShirt` states before them.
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
    arcs: Shirt.IQuarters,
    ease: Shirt.IQuarters,
    face: "front" | "back",
  ): Formula => ({ sum: [arcs[quarter[face]], ease[quarter[face]]] });
  // What both faces have over the chest together, halved.
  const run = (arcs: Shirt.IQuarters, ease: Shirt.IQuarters): Formula => ({
    product: [
      0.5,
      {
        sum: FACES.flatMap((face): Formula[] => [
          eased(arcs, ease, face),
          { product: [-1, `${side}.chest.${face}`] },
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
  const narrowest = (value: "out" | "height"): Formula => ({
    leastBy: levels.map(({ id }) => ({
      by: `${id}.out`,
      value: `${id}.${value}`,
    })),
  });
  const widened = (out: string, face: "front" | "back"): Formula => ({
    sum: [`${side}.chest.${face}`, out],
  });
  return [
    ...FACES.map((face) => ({
      id: `${side}.chest.${face}`,
      value: eased(params.chest, params.chestEase, face),
    })),
    { id: `${side}.hip.out`, value: run(params.hip, params.hipEase) },
    ...levels.flatMap(({ id, drop, arcs, ease }): Figure[] => [
      { id: `${id}.height`, value: { sum: ["underarm", { product: [-1, drop] }] } },
      { id: `${id}.out`, value: run(arcs, ease) },
      {
        id: `${id}.width`,
        value: { sum: FACES.map((face) => eased(arcs, ease, face)) },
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
              most: [
                {
                  sum: [`${id}.height`, { product: [-1, `${side}.waist.height`] }],
                },
                {
                  sum: [`${side}.waist.height`, { product: [-1, `${id}.height`] }],
                },
              ],
            },
          })),
        ]
      : []),
    {
      id: `${side}.hem.out`,
      value: levels.length
        ? { most: [`${side}.hip.out`, `${side}.waist.out`] }
        : `${side}.hip.out`,
    },
    ...FACES.map((face) => ({
      id: `${side}.hem.${face}`,
      value: widened(`${side}.hem.out`, face),
    })),
  ];
}
