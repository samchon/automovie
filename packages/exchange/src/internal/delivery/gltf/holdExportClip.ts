import type { IAutoMovieExportSource } from "@automovie/interface";

/**
 * Prolong an evaluator that ends too early. Past its end every channel keeps the
 * value of its last instant, which becomes a key because the law changes there.
 */
export function holdExportClip(
  clip: IAutoMovieExportSource.IClip,
  duration: number,
): IAutoMovieExportSource.IClip {
  const { channels, sample, duration: end } = clip;
  const held = (seconds: number, side: "before" | "at" | "after"): boolean =>
    seconds > end || (seconds === end && side === "after");
  return {
    ...clip,
    duration,
    sample: sample && ((seconds, side) =>
      held(seconds, side) ? sample(end, "at") : sample(seconds, side)),
    channels: channels?.map(
      (
        channel: IAutoMovieExportSource.IChannel,
      ): IAutoMovieExportSource.IChannel => ({
        ...channel,
        times: [...channel.times.filter((time: number): boolean => time < end), end],
        derivative: channel.derivative && ((seconds, side): ArrayLike<number> =>
          held(seconds, side)
            ? Array.from(channel.derivative!(end, "before"), (): number => 0)
            : channel.derivative!(seconds, side)),
      }),
    ),
  };
}
