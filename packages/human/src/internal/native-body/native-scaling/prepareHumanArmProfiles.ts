import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanNativeFields,
} from "@automovie/interface";

import { humanNativeScaleProfileCreate } from "../../shape-curves/native-scale-profile/humanNativeScaleProfileCreate";
import type { IHumanNativeBuildParams } from "./IHumanNativeBuildParams";
import { humanCaliperRatios } from "./humanCaliperRatios";
import { humanHandScaleSites } from "./humanHandScaleSites";

type Site = readonly [number, AutoMovieVector2Tuple];
type Fields = Pick<IAutoMovieHumanNativeFields, "arm" | "extremities">;

/**
 * Preserve the measured terminal hold when there is no distal reading.
 * A new plane between peak forearm girth and stylion determines the
 * transition across the wrist band. Both charts then evaluate the same
 * quintic in the common material coordinate, with independent protections.
 */
export function prepareHumanArmProfiles(
  fields: Fields,
  zero: Fields,
  preset: Pick<IHumanNativeBuildParams, "arm" | "armEndMm" | "extremities">,
  arm: readonly Site[],
  hand: readonly Site[],
) {
  const wrist = preset.arm.find(([key]) => key === "wrist")![1];
  const peak = preset.arm.find(([key]) => key === "forearm")![1];
  const armSites: Site[] = [
    ...preset.arm.filter(([key]) => key !== "wrist").map(
      ([key, station]): Site => [station, humanCaliperRatios(fields.arm[key], zero.arm[key])],
    ),
    ...arm,
  ].sort(([a], [b]) => a - b);
  const handSites = [
    ...humanHandScaleSites(fields, zero, wrist, preset.extremities.hand),
    ...hand,
  ].sort(([a], [b]) => a - b);
  if (armSites.at(-1)![0] > peak || handSites[0]![0] < wrist) {
    const profile = humanNativeScaleProfileCreate([...armSites, ...handSites]);
    return { armSites, handSites, armProfile: profile, handProfile: profile };
  }
  return {
    armSites, handSites,
    armProfile: humanNativeScaleProfileCreate([
      ...armSites, [preset.armEndMm, handSites[0]![1]],
    ]),
    handProfile: humanNativeScaleProfileCreate(handSites),
  };
}
