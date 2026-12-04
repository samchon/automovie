import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieHumanLimbReference } from "@automovie/interface";

/*
 * Prepare a held leg's angles on a minimum-jerk share between two.
 * Parameter from: The angles left.
 * Parameter to: The angles reached.
 * Returns: The reader of the angles, from the ratio, clamped to 0 to 1.
 */
export function prepareCrutchSitKitLeg(
  from: IAutoMovieHumanLimbReference,
  to: IAutoMovieHumanLimbReference,
): (ratio: number) => IAutoMovieHumanLimbReference {
  const mixes: readonly ICrutchSitKitMix[] = [
    prepareCrutchSitKitMix(from.upper, to.upper),
    prepareCrutchSitKitMix(from.lower, to.lower),
  ];
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (ratio: number): IAutoMovieHumanLimbReference => {
    const s: number = share(Math.min(1, Math.max(0, ratio)));
    return {
      upper: mixes[0]!(s),
      lower: mixes[1]!(s),
    };
  };
}

/*
 * The reader of the angles' mix between two sets on a share.
 */
type ICrutchSitKitMix = (s: number) => [number, number, number];

/*
 * Prepare the mix of three angles with their three differences.
 */
function prepareCrutchSitKitMix(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): ICrutchSitKitMix {
  const d0: number = b[0] - a[0];
  const d1: number = b[1] - a[1];
  const d2: number = b[2] - a[2];
  return (s: number): [number, number, number] => [
    a[0] + d0 * s,
    a[1] + d1 * s,
    a[2] + d2 * s,
  ];
}
