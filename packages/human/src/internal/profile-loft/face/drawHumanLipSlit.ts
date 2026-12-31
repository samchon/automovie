import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_LIP_THICKNESS } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_LIP_THICKNESS";
import { reflectHumanPoint } from "../reflectHumanPoint";
import { HUMAN_LIP_SLIT_END } from "./HUMAN_LIP_SLIT_END";
import { HUMAN_LIP_STATIONS } from "./HUMAN_LIP_STATIONS";
import type { IHumanMouth } from "./IHumanMouth";

/** Finest cell as a share of mouth width (0.7 mm on a 50 mm mouth), capped below 0.78 * cut so at least two cells span the closed slit height. */
const DETAIL_SHARE: number = 0.7 / 50;
const DETAIL_CUT_CAP: number = 0.7 / 0.9;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.45, 0.85];
/**
 * Draw the slit between the closed lips, which opens the mouth behind them. It
 * breaks through the front of both lips and runs on to the teeth.
 */
export function drawHumanLipSlit(
  mouth: IHumanMouth,
  upperLipThickness: number = HUMAN_MOUTH_PRIOR_LIP_THICKNESS,
  lips?: AutoMovieGeometryLoftAssembly.ISketch,
): AutoMovieGeometryLoftAssembly.ISketch {
  const { cut, open } = mouth.slit;
  const width: number = 2 * mouth.half;
  const detail: number = Math.min(
    DETAIL_CUT_CAP * cut,
    DETAIL_BOUNDS[1],
    Math.max(DETAIL_BOUNDS[0], DETAIL_SHARE * width),
  );
  const parted: number = Math.max(cut, PARTED * width);
  const round: number = ROUND * width;
  // The upper incisors are placed relative to labrale superius
  // (placeHumanMouthTeeth). A slit ending at a fixed fraction of mouth
  // width can stop before the vestibule when stomion lies farther forward.
  const labial: number = mouth.border(0, "upper")[1] - upperLipThickness;
  const extension: number = Math.max(0, mouth.contact(0)[1] - labial - mouth.slit.behind(0));
  const left: AutoMovieVector3Tuple[][] = HUMAN_LIP_STATIONS.map((side, i) => {
    const [up, ahead] = mouth.contact(side);
    // On full lips stomion can stand ahead of both borders. Leave room
    // for the rounded nose of the cutter on the outside of the contact.
    // The first roof point must precede the midpoint by at least half a cut.
    const section = lips?.rows[(lips.rows.length - 1) / 2 + i];
    const outside = section ? exposed(section, up, cut) : ahead;
    const front: number = Math.max(mouth.slit.front(side), ahead + 2 * round + cut, outside + round + cut / 2);
    const behind: number = mouth.slit.behind(side);
    // Extend only the parted walls. A quartic with zero slope at both
    // ends leaves the seal and the commissures in their original places.
    const taper: number = 1 - (side * side) / (HUMAN_LIP_SLIT_END * HUMAN_LIP_SLIT_END);
    const reach: number = behind + extension * taper * taper;
    // From the front over the closed part into the open one.
    const roof: readonly (readonly [ahead: number, high: number])[] = [
      [front - round, cut], [(front + ahead) / 2, cut], [ahead - open.from * behind, cut],
      [ahead - open.to * behind, parted], [ahead - (reach + open.to * behind) / 2, parted],
    ];
    return [
      [front, 0] as const, ...roof, [ahead - reach, 0] as const, ...roof.map((
        [at, high],
      ) => [at, -high] as const).reverse(),
    ].map(([at, high]): AutoMovieVector3Tuple => [side * mouth.half, up + high, at]);
  });
  const [up, ahead] = mouth.contact(HUMAN_LIP_SLIT_END);
  const end: AutoMovieVector3Tuple = [
    HUMAN_LIP_SLIT_END * mouth.half,
    up,
    ahead - POINT * width,
  ];
  return {
    detail,
    start: reflectHumanPoint(end),
    end,
    rows: [
      ...left.slice(1).reverse().map((row) => row.map(reflectHumanPoint)),
      ...left,
    ],
  };
}

/**
 * Furthest reach of the positive lip section within the height of the
 * opening. Either red can stand ahead of both borders. Clip every chord
 * to the two seal levels, including chords spanning the entire slit.
 * Extending the cutter here leaves both contacts and its height intact.
 */
function exposed(row: readonly AutoMovieVector3Tuple[], up: number, cut: number): number {
  let reach = -Infinity;
  let [, y, z] = row.at(-1)!;
  const low = up - cut;
  const high = up + cut;
  for (const [, next, ahead] of row) {
    if (next >= low && next <= high) reach = Math.max(reach, ahead);
    if ((y < low) !== (next < low))
      reach = Math.max(reach, z + (low - y) * (ahead - z) / (next - y));
    if ((y > high) !== (next > high))
      reach = Math.max(reach, z + (high - y) * (ahead - z) / (next - y));
    y = next;
    z = ahead;
  }
  return reach;
}
/** How far its end lies behind the contact, as a share of the mouth's width. */
const POINT: number = 0.019;
/** Half the height of the slit at its rear, where the lips part to the teeth, as a share of the mouth's width. */
const PARTED: number = 0.0266;

/** Way over which its front rounds off, as a share of the mouth's width. */
const ROUND: number = 0.0152;
