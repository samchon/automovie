import type { IAutoMovieHumanLegGirth } from "@automovie/interface";
import { AutoMovieHumanLegStations } from "../../../generation/AutoMovieHumanLegStations";

import { THIGH } from "./THIGH";
import { THIGH_SITE } from "./THIGH_SITE";

export function tapeStation(input: IAutoMovieHumanLegGirth.IInput): number {
  const share: number = AutoMovieHumanLegStations.heightAt(
    input.bones,
    "thigh",
    THIGH_SITE,
  );
  const next: number = AutoMovieHumanLegStations.heightAt(
    input.bones,
    "thigh",
    THIGH[1]![0],
  );
  return input.site !== undefined &&
    input.site > next
    ? input.site
    : share;
}
