import type {
  IAutoMovieHumanLegGirth,
  IAutoMovieHumanLegProfile,
  IAutoMovieHumanLegStations,
} from "@automovie/interface";

import { humanMonotoneCubicPrepareInterpolate } from "../../loft-curves/monotone-cubic/humanMonotoneCubicPrepareInterpolate";
import { humanLegProfileJoined } from "../leg-profile/humanLegProfileJoined";
import { humanLegStationsHeightAt } from "../leg-stations/humanLegStationsHeightAt";
import { HUMAN_LEG_GIRTH_MID_PATELLA } from "./HUMAN_LEG_GIRTH_MID_PATELLA";
import { HUMAN_LEG_GIRTH_SHANK } from "./HUMAN_LEG_GIRTH_SHANK";
import { HUMAN_LEG_GIRTH_THIGH } from "./HUMAN_LEG_GIRTH_THIGH";
import { HUMAN_LEG_GIRTH_THIGH_SITE } from "./HUMAN_LEG_GIRTH_THIGH_SITE";
import { humanLegGirthRatioAt } from "./humanLegGirthRatioAt";
import { humanLegGirthTapeStation } from "./humanLegGirthTapeStation";

/**
 * The girth law.
 *
 * @param input The tapes, the joints and the scale.
 * @returns The girth the section asks for at a station, mm, held at the end
 *   knots past them.
 */
export function humanLegGirthOf(
  input: IAutoMovieHumanLegGirth.IInput,
): IAutoMovieHumanLegGirth.OfResult {
  const tapes: IAutoMovieHumanLegGirth.ITapes = input.tapes;
  const bones: IAutoMovieHumanLegStations.IBones = input.bones;
  const thighSite: number = humanLegGirthRatioAt(
    HUMAN_LEG_GIRTH_THIGH,
    HUMAN_LEG_GIRTH_THIGH_SITE,
  );
  const knots: [number, number][] = [
    ...[...HUMAN_LEG_GIRTH_SHANK]
      .reverse()
      .map(([share, ratio]: readonly [number, number]): [number, number] => [
        humanLegStationsHeightAt(bones, "shank", share),
        ratio * tapes.calf,
      ]),
    [bones.knee - HUMAN_LEG_GIRTH_MID_PATELLA * input.scale, tapes.knee],
    ...[...HUMAN_LEG_GIRTH_THIGH]
      .reverse()
      .map(([share, ratio]: readonly [number, number]): [number, number] => [
        share === HUMAN_LEG_GIRTH_THIGH_SITE
          ? humanLegGirthTapeStation(input)
          : humanLegStationsHeightAt(bones, "thigh", share),
        (ratio / thighSite) * tapes.thigh,
      ]),
  ];

  // Heights must rise strictly through the knots: shank rows, the knee site, thigh rows.
  for (let i: number = 1; i < knots.length; i++)
    if (knots[i]![0] <= knots[i - 1]![0])
      throw new Error("The girth law's sites are not in order along the leg");

  // The rings are the law's first and last knots, by the table's ring rule.
  function end(
    e: IAutoMovieHumanLegProfile.IEnd | undefined,
  ): IAutoMovieHumanLegProfile.IKnot | undefined {
    return e === undefined ? undefined : { at: e.at, value: e.values[0]! };
  }
  const joined: [number, number][] = humanLegProfileJoined(
    knots.map(
      ([at, value]: [number, number]): IAutoMovieHumanLegProfile.IKnot => ({
        at,
        value,
      }),
    ),
    end(input.ends?.bottom),
    end(input.ends?.top),
  ).map((k: IAutoMovieHumanLegProfile.IKnot): [number, number] => [
    k.at,
    k.value,
  ]);
  return humanMonotoneCubicPrepareInterpolate(joined);
}
