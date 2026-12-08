import type {
  IAutoMovieHumanLegReliefWindow,
  IAutoMovieHumanLegReliefs,
  IAutoMovieHumanLegStations,
  IAutoMovieLoftContract,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanLegReliefWindowCreate } from "../leg-relief-window/humanLegReliefWindowCreate";
import { HUMAN_LEG_RELIEF_WINDOWS_ALL } from "../leg-relief-windows/HUMAN_LEG_RELIEF_WINDOWS_ALL";
import { humanLegStationsHeightAt } from "../leg-stations/humanLegStationsHeightAt";

/**
 * The reliefs of one leg.
 *
 * @param bones The joints' heights, mm.
 * @param girth The girth the law asks for at a station, mm.
 * @param span The leg's own stations, from the ankle ring to the crotch ring,
 *   mm.
 * @param crotchReach The span under the crotch ring over which the trunk's
 *   ring hands the skin over to the leg's law, mm; a window anchored at the
 *   crotch stands at its end. Absent (a leg read without its crotch ring),
 *   every window stands at its share.
 * @param diagnostics The list a relief that cannot be placed is recorded in;
 *   the leg keeps its base there (level 3 for a bump, 4 for a recess).
 * @param furrow The person's gluteal furrow height, mm: a window anchored at
 *   the crotch stands there when it lies inside the leg, the fold being where
 *   the furrow is.
 */
export function humanLegReliefsOf(
  bones: IAutoMovieHumanLegStations.IBones,
  girth: IAutoMovieHumanLegReliefs.OfGirth,
  span: IAutoMovieHumanLegReliefs.OfSpan,
  crotchReach?: number,
  diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [],
  furrow?: number,
): IAutoMovieLoftRelief[] {
  function centre(w: IAutoMovieHumanLegReliefWindow.IWindow): number {
    return w.anchor === "crotch" &&
      furrow !== undefined &&
      furrow > span[0] &&
      furrow < span[1]
      ? furrow
      : w.anchor === "crotch" && crotchReach !== undefined
        ? span[1] - crotchReach
        : humanLegStationsHeightAt(bones, w.segment, w.share);
  }
  return HUMAN_LEG_RELIEF_WINDOWS_ALL.filter(
    (w: IAutoMovieHumanLegReliefWindow.IWindow): boolean => {
      const at: number = centre(w);
      return at > span[0] && at < span[1];
    },
  ).flatMap(
    (w: IAutoMovieHumanLegReliefWindow.IWindow): IAutoMovieLoftRelief[] => {
      const at: number = centre(w);
      try {
        return [
          humanLegReliefWindowCreate(w, {
            bones,
            radius: girth(at) / (2 * Math.PI),
            at,
          }),
        ];
      } catch (error) {
        const inward: boolean =
          w.axis[0] * Math.cos(w.angle) + w.axis[2] * Math.sin(w.angle) < 0;
        diagnostics.push({
          producer: w.name,
          level: inward ? 4 : 3,
          contract:
            "a relief window has a positive local radius at its centre",
          detail: error instanceof Error ? error.message : String(error),
        });
        return [];
      }
    },
  );
}
