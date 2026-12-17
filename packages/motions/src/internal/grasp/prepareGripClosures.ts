import type {
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/**
 * Remember finger closure for one hand, material target and starting pose.
 *
 * Read every component again because a course can reuse a wrist object.
 * Numeric interpolation alone would merge the two signs of zero.
 */
export function prepareGripClosures(
  admit: (
    wrist: IAutoMovieMotionHumanHand.IWrist,
  ) => IAutoMovieMotionHumanGrip.ICloseResult | null,
): {
  accepts: (wrist: IAutoMovieMotionHumanHand.IWrist) => boolean;
  known: (
    wrist: IAutoMovieMotionHumanHand.IWrist,
  ) => IAutoMovieMotionHumanGrip.ICloseResult | undefined;
} {
  const results: Map<string, IAutoMovieMotionHumanGrip.ICloseResult | null> = new Map();
  function part(value: number): string | number {
    return Object.is(value, -0) ? "-0" : value;
  }
  function key({ point, rotation }: IAutoMovieMotionHumanHand.IWrist): string {
    return `${part(point.x)},${part(point.y)},${part(point.z)},${part(rotation.x)},${part(rotation.y)},${part(rotation.z)},${part(rotation.w)}`;
  }
  function accepts(wrist: IAutoMovieMotionHumanHand.IWrist): boolean {
    const id: string = key(wrist);
    let result: IAutoMovieMotionHumanGrip.ICloseResult | null | undefined = results.get(
      id,
    );
    if (result === undefined) {
      result = admit(wrist);
      results.set(id, result);
    }
    return result !== null;
  }
  function known(
    wrist: IAutoMovieMotionHumanHand.IWrist,
  ): IAutoMovieMotionHumanGrip.ICloseResult | undefined {
    return results.get(key(wrist)) ?? undefined;
  }
  return { accepts, known };
}
