import type { IAutoMovieDeliveryCrop } from "@automovie/interface";

/** The window at a share between two, where an omitted one is the whole picture. */
export function mixCrop(
  from: IAutoMovieDeliveryCrop | undefined,
  to: IAutoMovieDeliveryCrop | undefined,
  share: number,
): IAutoMovieDeliveryCrop {
  const whole: IAutoMovieDeliveryCrop = {
    left: 0,
    top: 0,
    right: 1,
    bottom: 1,
  };
  const a: IAutoMovieDeliveryCrop = from ?? whole;
  const b: IAutoMovieDeliveryCrop = to ?? whole;
  function mix(edge: keyof IAutoMovieDeliveryCrop): number {
    return (1 - share) * a[edge] + share * b[edge];
  }
  return {
    left: mix("left"),
    top: mix("top"),
    right: mix("right"),
    bottom: mix("bottom"),
  };
}
