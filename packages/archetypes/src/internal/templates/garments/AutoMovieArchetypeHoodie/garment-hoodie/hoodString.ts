import { AutoMovieArchetypeGarmentSeam } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import type { AutoMovieArchetypeHoodie } from "../../../../../templates/garments/AutoMovieArchetypeHoodie";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";
import { garmentLimits } from "../garment-pattern/garmentLimits";

const SIDES = [
  ["left", "Left"],
  ["right", "Right"],
] as const;

/**
 * Both drawstrings, each a strip that is sewn to the run `eyelet` of its half of
 * the hood and folds down there over the front. They start before the fronts, turned
 * as they hang, so their inner side shows.
 */
export function hoodString(
  strings: AutoMovieArchetypeHoodie.IStrings,
  /** The hood is around the head. */
  up: boolean,
): Required<Pick<IGarmentPart, "figures" | "pieces" | "seams" | "folds" | "sites" | "limits">> {
  const { length, width } = strings;
  const end = { at: 0, plus: { "strings.length": -1 } };
  return {
    figures: [{ id: "strings.length", value: length }],
    pieces: SIDES.map(([side]) => {
      const open = { allowance: 0, opening: `${side}.string` };
      return {
        id: `${side}.string`,
        grain: { x: 0, y: 1 },
        mirror: side === "right",
        placement: {
          pivot: { x: width, y: 0 },
          translation: {
            x: side === "left" ? GARMENT_STAND.middle : -GARMENT_STAND.middle,
            y: up ? GARMENT_STAND.hood : 0,
            z: GARMENT_STAND.lapel,
          },
          turn: { y: 180 },
          around: "trunk",
          layer: 1,
        },
        runs: [
          { id: "end", from: { x: 0, y: end }, ...open },
          { id: "outer", from: { x: width, y: end }, ...open },
          { id: "top", from: { x: width, y: 0 }, allowance: 0 },
          { id: "inner", from: { x: 0, y: 0 }, ...open },
        ],
      };
    }),
    seams: SIDES.map(([side]) =>
      AutoMovieArchetypeGarmentSeam.sew({
        id: `${side}.string`,
        a: `${side}.string`,
        b: `${side}.hood`,
        runs: ["top"],
        others: ["eyelet"],
      }).seams![0]!,
    ),
    folds: SIDES.map(([side]) => ({
      id: `${side}.string`,
      piece: `${side}.string`,
      points: [
        { x: 0, y: 0 },
        { x: width, y: 0 },
      ],
      degrees: 180,
    })),
    sites: SIDES.map(([side]) => ({
      type: "ledge",
      id: `${side}Drawstring`,
      side: "inner",
      at: { type: "run", piece: `${side}.string`, run: "end" },
    })),
    limits: garmentLimits("strings", strings, ["length", "width"], {
      above: 0,
      reason: "a measure is positive",
    }),
  };
}
