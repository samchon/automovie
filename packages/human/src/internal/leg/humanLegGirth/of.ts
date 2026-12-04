import type { IAutoMovieHumanLegGirth, IAutoMovieHumanLegProfile, IAutoMovieHumanLegStations } from "@automovie/interface";
import { AutoMovieHumanMonotoneCubic } from "../../../lofting/AutoMovieHumanMonotoneCubic";
import { AutoMovieHumanLegProfile } from "../../../generation/AutoMovieHumanLegProfile";
import { AutoMovieHumanLegStations } from "../../../generation/AutoMovieHumanLegStations";

import { MID_PATELLA } from "./MID_PATELLA";
import { SHANK } from "./SHANK";
import { THIGH } from "./THIGH";
import { THIGH_SITE } from "./THIGH_SITE";
import { ratioAt } from "./ratioAt";
import { tapeStation } from "./tapeStation";

export function of(
  input: IAutoMovieHumanLegGirth.IInput,
): IAutoMovieHumanLegGirth.OfResult {
  const tapes: IAutoMovieHumanLegGirth.ITapes = input.tapes;
  const bones: IAutoMovieHumanLegStations.IBones = input.bones;
  const thighSite: number = ratioAt(THIGH, THIGH_SITE);
  const knots: [number, number][] = [
    ...[...SHANK]
      .reverse()
      .map(([share, ratio]: readonly [number, number]): [number, number] => [
        AutoMovieHumanLegStations.heightAt(bones, "shank", share),
        ratio * tapes.calf,
      ]),
    [bones.knee - MID_PATELLA * input.scale, tapes.knee],
    ...[...THIGH]
      .reverse()
      .map(([share, ratio]: readonly [number, number]): [number, number] => [
        share === THIGH_SITE
          ? tapeStation(input)
          : AutoMovieHumanLegStations.heightAt(bones, "thigh", share),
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
  const joined: [number, number][] = AutoMovieHumanLegProfile.joined(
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
  return AutoMovieHumanMonotoneCubic.prepareInterpolate(joined);
}
