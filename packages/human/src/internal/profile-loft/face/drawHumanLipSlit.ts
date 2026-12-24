import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanMouth } from "./IHumanMouth";

const DETAIL: number = 0.7;
const SIDES: readonly number[] = [0, 0.15, 0.3, 0.45, 0.58, 0.7, 0.8, 0.88];
/**
 * Draw the slit between the closed lips, which opens the mouth behind them. It
 * breaks through the front of both lips and runs on to the teeth.
 */
export function drawHumanLipSlit(
  mouth: IHumanMouth,
): AutoMovieGeometryLoftAssembly.ISketch {
  const { cut, open } = mouth.slit;
  const width: number = 2 * mouth.half;
  const parted: number = Math.max(cut, PARTED * width);
  const left: AutoMovieVector3Tuple[][] = SIDES.map((side) => {
    const [up, ahead] = mouth.contact(side);
    const [front, behind]: [number, number] = [mouth.slit.front(side), mouth.slit.behind(side)];
    // From the front over the closed part into the open one.
    const roof: readonly (readonly [ahead: number, high: number])[] = [
      [front - ROUND * width, cut], [(front + ahead) / 2, cut], [ahead - open.from * behind, cut],
      [ahead - open.to * behind, parted], [ahead - (1 + open.to) / 2 * behind, parted],
    ];
    return [
      [front, 0] as const, ...roof, [ahead - behind, 0] as const, ...roof.map((
        [at, high],
      ) => [at, -high] as const).reverse(),
    ].map(([at, high]): AutoMovieVector3Tuple => [side * mouth.half, up + high, at]);
  });
  const [up, ahead] = mouth.contact(TIP);
  const end: AutoMovieVector3Tuple = [TIP * mouth.half, up, ahead - POINT * width];
  return {
    detail: DETAIL,
    start: reflect(end),
    end,
    rows: [...left.slice(1).reverse().map((row) => row.map(reflect)), ...left],
  };
}
/** Its end as a share of the way to the corner, and how far that lies behind the contact as a share of the mouth's width. */
const TIP: number = 0.93;
const POINT: number = 0.019;
/** Half the height of the slit at its rear, where the lips part to the teeth, as a share of the mouth's width. */
const PARTED: number = 0.0266;

/** Way over which its front rounds off, as a share of the mouth's width. */
const ROUND: number = 0.0152;

function reflect(
  [left, up, ahead]: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [-left, up, ahead];
}
