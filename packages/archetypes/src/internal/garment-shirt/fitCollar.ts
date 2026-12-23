import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";

const SIDES = ["left", "right"] as const;

/**
 * Fit a collar with a lapel in each front to the neckline and sew it on: `<side>.neckFront` is the
 * length from the centre front to the shoulder and `<side>.neckBack` the one
 * from there to the centre back.
 *
 * @param front The second word of the front pieces' names.
 * @param back The back piece.
 */
export function fitCollar(
  params: Pick<Shirt.IParams, "left" | "right" | "torso" | "halfNeck">,
  front: string,
  back: string,
): Required<Pick<IGarmentPart, "figures" | "unknowns" | "solve" | "seams">> {
  return {
    // No neckline is longer than the way down the torso and out to the shoulder.
    figures: SIDES.map((side) => ({
      id: `${side}.neckReach`,
      value: {
        type: "sum",
        values: [params.torso, (params[side] ?? params.left).shoulder],
      },
    })),
    unknowns: SIDES.flatMap((side) =>
      ["neckFront", "neckBack"].map((name) => ({
        id: `${side}.${name}`,
        from: params.halfNeck,
        below: `${side}.neckReach`,
      })),
    ),
    solve: SIDES.flatMap((side) => [
      {
        unknowns: [`${side}.neckFront`],
        lengths: [
          {
            runs: [{ piece: `${side}.${front}`, run: "bottom" }],
            equals: {
              runs: ["front", "placket"].map((name) => ({
                piece: `${side}.${name}`,
                run: "neck",
              })),
            },
          },
        ],
      },
      {
        unknowns: [`${side}.neckBack`],
        lengths: [
          {
            runs: [{ piece: back, run: `bottom.${side}` }],
            equals: { runs: [{ piece: `${side}.back`, run: "neck" }] },
          },
        ],
      },
    ]),
    // A band walks against the neckline: on the left from the centre front to the
    // shoulder, on the right the other way.
    seams: SIDES.flatMap((side) => [
      {
        id: `${side}.neckFront`,
        a: walk(side, ["bottom"]).map(
          (edge) => ({ panel: `${side}.${front}`, edge, from: 0, to: 1 }),
        ),
        b: walk(side, [["placket", "neck"], ["front", "neck"]]).map(
          ([name, edge]) => ({ panel: `${side}.${name}`, edge: edge!, from: 1, to: 0 }),
        ),
      },
      {
        id: `${side}.neckBack`,
        a: [{ panel: back, edge: `bottom.${side}`, from: 0, to: 1 }],
        b: [{ panel: `${side}.back`, edge: "neck", from: 1, to: 0 }],
      },
    ]),
  };
}

/** What a side meets from its centre front out to the shoulder, in the order in which it walks. */
function walk<Item>(side: "left" | "right", items: readonly Item[]): readonly Item[] {
  return side === "left" ? items : [...items].reverse();
}
