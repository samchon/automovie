import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import { lineHumanStations } from "./lineHumanStations";

/**
 * A flat or diamond-shaped cage can leave a third crest between two
 * fitted projections. A taut tape spans that interval. Keep its contacts,
 * and turn the raised medial arc into a hollow. Each ray can move only
 * if there is a depression and then a higher support farther out.
 *
 * ESTIMATE: carry this hollow up and down over the attachment of the
 * breast, stopping at the next measured tape. Both ends meet tangentially.
 */
export function carryHumanSternum(
  skin: IHumanLimbSkin, { place, fold, upper }: IHumanLimbForm.IBreast, stations: IHumanLimbForm["stations"],
): IHumanLimbSkin["radius"] | undefined {
  const levels = Array.from({ length: 90 }, (_, i) =>
    skin.radius(place, 90 - i) * HUMAN_TAPE_DIRECTIONS[i]!.cos);
  const peaks = [...levels];
  for (let i = peaks.length - 2; i >= 0; --i) peaks[i] = Math.max(peaks[i]!, peaks[i + 1]!);
  if (peaks[0] === levels[0]) return undefined;
  let support = levels[0]!;
  const cuts = levels.map((height, i) => {
    support = Math.max(support, height);
    let drop = 0;
    for (let j = i + 1; j < peaks.length && peaks[j]! > support; ++j) {
      const floor = levels[j]!;
      if (floor >= height || floor <= 0) continue;
      // A pair at the same height as the median has no clearance.
      // Reach full relief when it stands as far above as the valley
      // lies below. The harmonic reflection floor^2/height stays
      // positive even for a very deep authored depression.
      const share = (peaks[j]! - support) / (peaks[j]! - floor);
      const rest = Math.max(0, 1 - 2 * share);
      const gain = 1 - rest * rest;
      drop = Math.max(drop, (height - floor * floor / height) * gain);
    }
    return drop / HUMAN_TAPE_DIRECTIONS[i]!.cos;
  });
  if (!cuts.some((cut) => cut > 0)) return undefined;
  // Both slopes vanish at the centre and at the last supported ray.
  const profile = lineHumanStations(cuts.map((_, i) => i), cuts, undefined, [0, 0]);
  for (const station of stations) {
    if (station.alone || station.section === "chest") continue;
    if (station.place < place) fold = Math.min(fold, place - station.place);
    else if (station.place > place) upper = Math.min(upper, station.place - place);
  }
  return (at, direction) => {
    const angle = Math.abs(AutoMovieGeometryMath.shortestDegrees(direction - 90));
    if (angle >= cuts.length - 1 || at <= place - fold || at >= place + upper) return 0;
    const t = Math.abs(at - place) / (at < place ? fold : upper);
    const rest = 1 - t;
    return profile(angle) * (rest * rest) * (1 + 2 * t);
  };
}
