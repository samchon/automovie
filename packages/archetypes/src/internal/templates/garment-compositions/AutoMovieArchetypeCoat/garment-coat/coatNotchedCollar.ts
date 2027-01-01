import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCoat } from "../../../../../templates/garments/AutoMovieArchetypeCoat";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { coatGorge } from "./coatGorge";

/**
 * A collar from one lapel round the neck to the other, seen from behind with the centre
 * back at the chart's origin and the wearer's right at positive `X`: the runs
 * `bottom.<side>.front` along the fronts, `bottom.<side>` behind, `<side>` along the
 * lapel up to its notch, the free end `<side>.notch`, and the edge `top`.
 *
 * It reads the unknowns `<side>.neckFront`, `<side>.neckSide` and `<side>.neckBack` of
 * `fitCollar`.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the outline of its
 *   undercollar
 */
export function coatNotchedCollar(
  params: AutoMovieArchetypeCoat.ITailored<IAutoMovieGarmentDeclaration.Formula>,
  lap: IAutoMovieGarmentDeclaration.Coordinate,
): IAutoMovieGarmentDeclaration.IPiece {
  const { width, standHeight, lapel, notch } = params.collar;
  const allowance: number = params.allowance.neck;
  const open = { allowance, opening: "neck" };
  /** A place on the neckline by the stretches between it and the centre back. */
  const out = (
    side: "left" | "right",
    ...stretches: readonly string[]
  ): Coordinate => ({
    at: 0,
    plus: Object.fromEntries(
      stretches.map((name) => [`${side}.${name}`, side === "left" ? -1 : 1]),
    ),
  });
  return {
    id: "collar",
    grain: { x: 0, y: 1 },
    placement: {
      translation: { x: 0, y: width, z: GARMENT_STAND.collar.back },
      turn: { y: 180 },
      around: "neck",
    },
    points: (["left", "right"] as const).flatMap((side) =>
      coatGorge({
        prefix: `${side}.`,
        edge: out(side, "neckBack", "neckSide", "neckFront"),
        start: out(side, "neckBack", "neckSide"),
        shoulder: out(side, "neckBack"),
        way: side === "left" ? 1 : -1,
        lap,
        halfNeck: params.halfNeck,
        torso: params.torso,
        standHeight,
        lapel,
        notch,
      }),
    ),
    runs: [
      { id: "bottom.left.front", from: "left.gorge", allowance },
      {
        id: "bottom.left",
        from: { x: out("left", "neckBack"), y: 0 },
        allowance,
      },
      { id: "bottom.right", from: { x: 0, y: 0 }, allowance },
      {
        id: "bottom.right.front",
        from: { x: out("right", "neckBack"), y: 0 },
        allowance,
      },
      { id: "right", from: "right.gorge", allowance },
      { id: "right.notch", from: "right.notch", ...open },
      {
        id: "top",
        from: "right.tip",
        bend: { middle: { x: 0, y: width } },
        segments: params.segments,
        ...open,
      },
      { id: "left.notch", from: "left.tip", ...open },
      { id: "left", from: "left.notch", allowance },
    ],
  };
}

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;
