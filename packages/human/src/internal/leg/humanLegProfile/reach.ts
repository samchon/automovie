import type { IAutoMovieHumanLegProfile, IAutoMovieHumanLegStations } from "@automovie/interface";
import { AutoMovieHumanLegStations } from "../../../generation/AutoMovieHumanLegStations";

import { joined } from "./joined";

export function reach(
  rows: readonly IAutoMovieHumanLegProfile.IRow[],
  bones: IAutoMovieHumanLegStations.IBones,
  at: number,
  side: "bottom" | "top",
): number {
  const sorted: IAutoMovieHumanLegProfile.IKnot[] = rows
    .map(
      (
        r: IAutoMovieHumanLegProfile.IRow,
      ): IAutoMovieHumanLegProfile.IKnot => ({
        at: AutoMovieHumanLegStations.heightAt(bones, r.segment, r.share),
        value: 0,
      }),
    )
    .sort(
      (
        a: IAutoMovieHumanLegProfile.IKnot,
        b: IAutoMovieHumanLegProfile.IKnot,
      ): number => a.at - b.at,
    );
  const ring: IAutoMovieHumanLegProfile.IKnot = { at, value: 0 };
  const placed: IAutoMovieHumanLegProfile.IKnot[] =
    side === "bottom"
      ? joined(sorted, ring, undefined)
      : joined(sorted, undefined, ring);
  return side === "bottom"
    ? placed[1]!.at - at
    : at - placed[placed.length - 2]!.at;
}
