import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCoat } from "../../../../../templates/garments/AutoMovieArchetypeCoat";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { coatGorge } from "./coatGorge";

/**
 * One side's lapel, with the front's edge at the chart's origin: the run `bottom` along
 * the neckline, `gorge` along the collar, on a notched lapel the free end `notch` up to
 * its point, and the free edge `outer`.
 *
 * A notched lapel ends at the seam that `coatGorge` draws and its edge is straight, as
 * the edge of the front that it goes on from. One that runs on into a shawl collar meets
 * it at the shoulder, and its edge bulges. The length is the unknown `<side>.neckFront`
 * of `fitCollar`.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the notched lapel of
 *   its jacket
 */
export function coatLapel(
  params:
    | AutoMovieArchetypeCoat.ITailored<IAutoMovieGarmentDeclaration.Formula>
    | AutoMovieArchetypeCoat.ICardigan<IAutoMovieGarmentDeclaration.Formula>,
  side: "left" | "right",
  /** Chart coordinate of the front's edge relative to the centre. */
  lap: IAutoMovieGarmentDeclaration.Coordinate,
): IAutoMovieGarmentDeclaration.IPiece {
  const { collar } = params;
  const { width } = collar;
  const { along, out } = ("bulge" in collar ? collar.bulge : undefined) ??
    BULGE;
  const allowance: number = params.allowance.neck;
  const edge: IAutoMovieGarmentDeclaration.IPoint = { x: 0, y: 0 };
  const end: IAutoMovieGarmentDeclaration.Coordinate = {
    at: 0,
    plus: { [`${side}.neckFront`]: 1 },
  };
  const free = { allowance, opening: "neck" };
  const shawl: Outline = {
    points: [
      { type: "point", id: "point", x: end, y: width },
      { type: "toward", id: "third", from: "point", to: edge, fraction: along },
      {
        type: "shift",
        id: "bulge",
        from: "third",
        degrees: {
          at: -90,
          of: [{ measure: "angle", from: "point", to: edge, times: 1 }],
        },
        length: {
          at: 0,
          of: [{ measure: "distance", from: "point", to: edge, times: out }],
        },
      },
    ],
    runs: [
      { id: "bottom", from: edge, allowance },
      { id: "gorge", from: { x: end, y: 0 }, allowance },
      {
        id: "outer",
        from: "point",
        bend: "bulge",
        segments: params.segments,
        ...free,
      },
    ],
  };
  return {
    id: `${side}.lapel`,
    grain: { x: 0, y: 1 },
    mirror: side === "right",
    placement: {
      translation: {
        x: { at: 0, plus: { "lapel.origin": side === "left" ? 1 : -1 } },
        y: width,
        z: GARMENT_STAND.lapel,
      },
      around: "neck",
    },
    ...(!("notch" in collar)
      ? shawl
      : {
          points: coatGorge({
            edge: 0,
            start: end,
            shoulder: { at: 0, plus: { [`${side}.neckFront`]: 1, [`${side}.neckSide`]: 1 } },
            way: 1,
            lap, halfNeck: params.halfNeck, torso: params.torso,
            standHeight: collar.standHeight, lapel: collar.lapel, notch: collar.notch,
          }),
          runs: [
            { id: "bottom", from: edge, allowance },
            { id: "gorge", from: "gorge", allowance },
            { id: "notch", from: "notch", ...free },
            { id: "outer", from: "point", ...free },
          ],
        }),
  };
}

/** The bulge of the source's shawl. */
const BULGE: NonNullable<AutoMovieArchetypeCoat.IShawl["bulge"]> = { along: 0.3, out: 0.2 };

type Outline = Pick<IAutoMovieGarmentDeclaration.IPiece, "points" | "runs">;
