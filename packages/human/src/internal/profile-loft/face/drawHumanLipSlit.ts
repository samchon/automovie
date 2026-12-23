import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanMouth } from "./IHumanMouth";

const DETAIL: number = 0.7;
const SIDES: readonly number[] = [0, 0.15, 0.3, 0.45, 0.58, 0.7, 0.8, 0.88];
const TIP: number = 0.93;
const POINTS: number = 12;
/**
 * Half the height of the slit at its front and at its rear, where the lips part
 * to the teeth, and how far it reaches before the line of contact and behind it,
 * in millimetres.
 */
const HIGH: number = 0.45;
const PARTED: number = 1.4;
const BEFORE: number = 1.6;
const BEHIND: number = 8.8;
/** Share of that depth in the corners, where the cheeks lie behind the lips. */
const SHALLOW: number = 0.45;

/** Draw the slit between the closed lips, which opens the mouth behind them. */
export function drawHumanLipSlit(mouth: IHumanMouth): AutoMovieGeometryLoftAssembly.ISketch {
  const left: AutoMovieVector3Tuple[][] = SIDES.map((side) => {
    const [up, ahead] = mouth.contact(side);
    const behind: number = BEHIND * (1 - (1 - SHALLOW) * side ** 4);
    const middle: number = ahead + (BEFORE - behind) / 2;
    const deep: number = (BEFORE + behind) / 2;
    return Array.from({ length: POINTS }, (_, i): AutoMovieVector3Tuple => {
      const turn: number = 2 * Math.PI * i / POINTS;
      const high: number = HIGH + (PARTED - HIGH) * (1 - Math.cos(turn)) / 2;
      return [side * mouth.half, up + high * Math.sin(turn), middle + deep * Math.cos(turn)];
    });
  });
  const [up, ahead] = mouth.contact(TIP);
  const end: AutoMovieVector3Tuple = [TIP * mouth.half, up, ahead - 1];
  return { detail: DETAIL, start: reflect(end), end, rows: [...left.slice(1).reverse().map((row) => row.map(reflect)), ...left] };
}

function reflect([left, up, ahead]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [-left, up, ahead];
}
