import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type { IAutoMovieHumanTongueRest } from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { HUMAN_MOUTH_PRIOR_TONGUE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_TONGUE";
import type { IHumanMouthTongueLaw } from "../mouth-prior/IHumanMouthTongueLaw";
import type { IHumanTongueSection } from "./IHumanTongueSection";

/**
 * The resting tongue's sections from its root to its tip, the ones its loft
 * runs through and its helpers (`deriveHumanTongueRig`) sit in.
 *
 * The law's sections (`HUMAN_MOUTH_PRIOR_TONGUE`) on the rest's length and
 * floor-to-dorsum height, each half width the law's on one scale: the
 * least-squares one that rests the margins of the sections beside the lower
 * arch one mucosa inside the arch's lingual faces
 * (`IAutoMovieHumanTongueRest.margin`). A section that would pass that gap
 * narrows to it, and those nearer the tip narrow with it: the tongue yields
 * to the teeth. Each end is a point that the loft closes round.
 *
 * The free blade follows the tip placed by the lower incisors. The shift
 * starts at the first molar and ends at the tip, with zero first and second
 * derivatives there. Lifting the blade keeps its depth. Lowering it
 * compresses the space above the floor.
 *
 * @param tongue The tongue's rest.
 * @param law The tongue's sections as shares.
 * @returns The sections by increasing share: the root's point, the law's
 *   sections and the tip's point.
 */
export function humanTongueSections(
  tongue: IAutoMovieHumanTongueRest,
  law: IHumanMouthTongueLaw = HUMAN_MOUTH_PRIOR_TONGUE,
): IHumanTongueSection[] {
  const length: number = tongue.tip - tongue.back;
  const height: number = tongue.dorsum - tongue.floor;
  const margin: [number, number][] = tongue.margin;
  if (!(length > 0 && height > 0))
    throw new Error("tongue requires a positive length and height");
  if (
    margin.length < 2 ||
    margin.some(
      ([x, half]: [number, number], k: number): boolean =>
        !(half > 0) || (k > 0 && !(x > margin[k - 1]![0])),
    )
  )
    throw new Error(
      "tongue requires a margin of positive half widths by increasing place",
    );

  // The room beside the tongue at station `x`: the lingual support margin,
  // linear between its points, less the mucosa. `Infinity` outside its span.
  let k = 0;
  function roomAt(x: number): number {
    if (x < margin[0]![0] || x > margin.at(-1)![0]) return Infinity;
    while (k > 0 && margin[k]![0] >= x) --k;
    while (k + 2 < margin.length && margin[k + 1]![0] < x) ++k;
    const [x0, z0]: [number, number] = margin[k]!;
    const [x1, z1]: [number, number] = margin[k + 1]!;
    return z0 + ((z1 - z0) * (x - x0)) / (x1 - x0) - HUMAN_MOUTH_PRIOR_MUCOSA;
  }
  const stations: number[] = law.shares.map(
    (share: number): number => tongue.back + share * length,
  );
  const rooms: number[] = stations.map(roomAt);
  let along: number = 0;
  let square: number = 0;
  rooms.forEach((room: number, i: number): void => {
    if (room === Infinity) return;
    if (room <= 0) throw new Error("a tongue section needs room inside the mucosa");
    along += law.width[i]! * room;
    square += law.width[i]! * law.width[i]!;
  });
  if (!(square > 0))
    throw new Error("tongue requires the lower arch beside its sections");

  const blade: number = tongue.tip - tongue.molars;
  const tipHeight: number = tongue.tipTop - tongue.floor;
  if (!(blade > 0 && tipHeight >= 0))
    throw new Error("tongue requires a tip ahead of the molars and on or above the floor");
  const neutral: number = law.tip * height;
  const rise: number = tipHeight - neutral;
  let scale: number = along / square;
  const held: IHumanTongueSection[] = law.shares.map(
    (share: number, i: number): IHumanTongueSection => {
      const level: number = law.centre[i]! * height;
      const bottom: number = law.bottom[i]! * height;
      const adjusted: number = level + rise * AutoMovieGeometryUnitStepOperations.smootherstepClamped((stations[i]! - tongue.molars) / blade);
      // A crown beside one section must not leave a later one wider in shares.
      scale = Math.min(scale, rooms[i]! / law.width[i]!);
      return {
        share,
        centre: tongue.floor + adjusted,
        up: law.top[i]! * height - level,
        down: rise > 0 ? level - bottom : adjusted - (bottom * tipHeight) / neutral,
        half: law.width[i]! * scale,
      };
    },
  );
  const point = (share: number, centre: number): IHumanTongueSection => ({
    share,
    centre,
    up: 0,
    down: 0,
    half: 0,
  });
  return [point(0, held[0]!.centre), ...held, point(1, tongue.tipTop)];
}
