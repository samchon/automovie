import type { ILoftRimMeeting } from "./ILoftRimMeeting";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import type { prepareLoftSlide } from "./prepareLoftSlide";

type Slide = Pick<ReturnType<typeof prepareLoftSlide>, "between" | "girth">;

/**
 * Tell on which side of a rim the slopes of its feet rise.
 *
 * Each part leaves the other one to the same side of the rim all along it. Where the rim folds, a
 * chord of it can run backwards, so the whole way decides and no single chord. This needs no closed
 * rim and no winding of it.
 *
 * @param slides The part that comes out, and the other one.
 * @returns 1 where they rise to the left, and -1 where they rise to the right.
 */
export function faceLoftRim(
  meetings: readonly ILoftRimMeeting[],
  samples: readonly Pick<ILoftSkinNet.IRimSample, "on">[],
  slides: readonly [Slide, Slide],
): 1 | -1 {
  let sum: number = 0;
  for (let i: number = 1; i < samples.length; ++i)
    for (const j of [0, 1] as const) {
      const [from, to] = [samples[i - 1]!.on[j], samples[i]!.on[j]];
      const [length, share] = slides[j].between(from.station, from.turn, meetings[i]!.places[j]);
      const [fromGirth, toGirth]: [number, number] = [
        slides[j].girth(from.station),
        slides[j].girth(to.station),
      ];
      sum += length * (from.slope[1] / fromGirth + to.slope[1] / toGirth);
      sum -= (fromGirth + toGirth) / 2 * share * (from.slope[0] + to.slope[0]);
    }
  return sum < 0 ? -1 : 1;
}
