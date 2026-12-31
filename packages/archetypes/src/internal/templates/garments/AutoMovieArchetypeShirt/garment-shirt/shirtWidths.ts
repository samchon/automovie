import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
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
 * - `<side>.level<i>.height` and `<side>.level<i>.<face>`: the height of each stated level
 *   and the finished widths there, so that each has its own ease.
 *
 * The cloth hangs from the lowest level over what lies below it, so the hem is never
 * narrower than that level. The figures read `underarm`, which `declareShirt` states
 * before them.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the hem no narrower
 *   than the waist, its one level
 */
export function shirtWidths(
  params: AutoMovieArchetypeShirt.IDraft<IAutoMovieGarmentDeclaration.Formula>,
  side: "left" | "right",
): readonly Figure[] {
  const quarter = {
    front: side === "left" ? "frontLeft" : "frontRight",
    back: side === "left" ? "backLeft" : "backRight",
  } as const;
  const eased = (
    arcs: AutoMovieArchetypeShirt.IParams<IAutoMovieGarmentDeclaration.Formula>["chest"],
    ease: AutoMovieArchetypeShirt.IQuarters<IAutoMovieGarmentDeclaration.Formula>,
    face: "front" | "back",
  ): Formula => ({
    type: "sum",
    values: [sectionArc(arcs, quarter[face]), ease[quarter[face]]],
  });
  const targets = (
    level: string,
    arcs: AutoMovieArchetypeShirt.IParams<IAutoMovieGarmentDeclaration.Formula>["chest"],
    ease: AutoMovieArchetypeShirt.IQuarters<IAutoMovieGarmentDeclaration.Formula>,
  ): Figure[] => FACES.map((face) => ({
    id: `${level}.eased.${quarter[face]}`,
    value: eased(arcs, ease, face),
  }));
  // What both faces have over the chest together, halved.
  const run = (level: string): Formula => ({
    type: "product",
    values: [
      0.5,
      {
        type: "sum",
        values: FACES.flatMap((face): Formula[] => [
          `${level}.eased.${quarter[face]}`,
          { type: "product", values: [-1, `${side}.chest.${face}`] },
        ]),
      },
    ],
  });
  const widths = (level: string): Figure[] => FACES.map((face) => ({
    id: `${side}.${level}.${face}`,
    value: {
      type: "sum",
      values: [`${side}.chest.${face}`, `${side}.${level}.out`],
    },
  }));
  const { levels } = params;
  return [
    ...targets("chest", params.chest, params.chestEase),
    ...FACES.map((face) => ({
      id: `${side}.chest.${face}`,
      value: `chest.eased.${quarter[face]}`,
    })),
    ...targets("hip", params.hip, params.hipEase),
    { id: `${side}.hip.out`, value: run("hip") },
    ...levels.flatMap(({ drop, arcs, ease }, i): Figure[] => [
      {
        id: `${side}.level${i}.height`,
        value: { type: "sum", values: ["underarm", { type: "product", values: [-1, drop] }] },
      },
      ...targets(`level${i}`, arcs, ease),
      { id: `${side}.level${i}.out`, value: run(`level${i}`) },
      ...widths(`level${i}`),
    ]),
    {
      id: `${side}.hem.out`,
      value: levels.length
        ? { type: "most", values: [`${side}.hip.out`, `${side}.level${levels.length - 1}.out`] }
        : `${side}.hip.out`,
    },
    ...widths("hem"),
  ];
}
