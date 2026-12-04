import type { IAutoMovieMotionHumanSignature } from "@automovie/interface";
import { prepareHumanSignatureTimes } from "./prepareHumanSignatureTimes";
import { prepareHumanSignatureBearing } from "./prepareHumanSignatureBearing";
import { HUMAN_SIGNATURE_STRIDE } from "./HUMAN_SIGNATURE_STRIDE";

/**
 * The gait over a window of steady travel.
 *
 * @param reader The performer.
 * @param start The window's start, seconds.
 * @param end The window's end, seconds.
 * @param rate Samples per second.
 * @returns The duty factor, the cadence and the strikes.
 */
export function measureHumanSignatureGait(
  reader: IAutoMovieMotionHumanSignature.IReader,
  start: number,
  end: number,
  rate: number = 120,
): IAutoMovieMotionHumanSignature.IGait {
  const ts: number[] = prepareHumanSignatureTimes(start, end, rate);
  const strikes: IAutoMovieMotionHumanSignature.IGait["strikes"] = [];
  let bearing: number = 0;
  for (const side of ["left", "right"] as const) {
    const bears: (t: number) => boolean = prepareHumanSignatureBearing(
      reader,
      side,
      0,
      start,
    );
    let before: boolean | undefined;
    let last: number | undefined;
    for (const t of ts) {
      const borne: boolean = bears(t);
      if (borne) bearing++;

      // A foot strikes once a stride: a contact that flickers within a
      // quarter second of the same foot's last strike (a heel handing the
      // load to the ball) is the same footfall.
      if (
        before === false &&
        borne &&
        (last === undefined || t - last >= HUMAN_SIGNATURE_STRIDE)
      ) {
        strikes.push({ time: t, side });
        last = t;
      }
      before = borne;
    }
  }
  strikes.sort((a, b): number => a.time - b.time);
  return {
    duty: bearing / (2 * ts.length),

    // Steps a minute from the mean interval between strikes, which a
    // window a few steps long would quantise if strikes were counted.
    cadence:
      strikes.length < 2
        ? 0
        : (60 * (strikes.length - 1)) /
          (strikes[strikes.length - 1]!.time - strikes[0]!.time),
    strikes,
  };
}
