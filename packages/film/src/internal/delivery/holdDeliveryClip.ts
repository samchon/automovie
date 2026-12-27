import type { IAutoMovieExportSource } from "@automovie/interface";

/**
 * Prolong an export clip evaluator past its end. Past `clip.duration` every
 * channel holds its final instant value with zero derivative, and the old end
 * becomes an explicit channel key because the motion law changes there.
 */
export function holdDeliveryClip(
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
        times: [
          ...channel.times.filter((time: number): boolean => time < end),
          end,
        ],
        derivative:
          channel.derivative &&
          ((seconds, side): ArrayLike<number> =>
            held(seconds, side)
              ? Array.from(channel.derivative!(end, "before"), (): number => 0)
              : channel.derivative!(seconds, side)),
      }),
    ),
  };
}
