import type { IAutoMovieHumanLegReliefWindow, IAutoMovieHumanLegReliefs, IAutoMovieHumanLegStations, IAutoMovieLoftContract, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanLegReliefWindow } from "../../../generation/AutoMovieHumanLegReliefWindow";
import { AutoMovieHumanLegReliefWindows } from "../../../generation/AutoMovieHumanLegReliefWindows";
import { AutoMovieHumanLegStations } from "../../../generation/AutoMovieHumanLegStations";

export function of(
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
        : AutoMovieHumanLegStations.heightAt(bones, w.segment, w.share);
  }
  return AutoMovieHumanLegReliefWindows.ALL.filter(
    (w: IAutoMovieHumanLegReliefWindow.IWindow): boolean => {
      const at: number = centre(w);
      return at > span[0] && at < span[1];
    },
  ).flatMap(
    (w: IAutoMovieHumanLegReliefWindow.IWindow): IAutoMovieLoftRelief[] => {
      const at: number = centre(w);
      try {
        return [
          AutoMovieHumanLegReliefWindow.create(w, {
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
