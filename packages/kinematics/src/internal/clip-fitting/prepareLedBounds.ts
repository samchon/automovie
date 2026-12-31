import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { INumberRates } from "../least-work/INumberRates";
import { lawVariation } from "../least-work/lawVariation";
import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";

/** How far coordinates change at most along a straight change of those that lead them. */
interface ILedChange {
  /** The change of each coordinate, in its own unit. Those that nothing leads have what was given. */
  readonly first: Float64Array;

  /** Greatest second rate of each over a change that takes one second. It is `Infinity` where a law can have a corner. */
  readonly second: Float64Array;
}

/**
 * Bound what the coordinates that follow others do while the leading ones change.
 *
 * A follower is no cubic where its leader is one. But its law has a greatest slope over the values that the leaders can
 * reach, and between two corners a greatest second one. Both go on through followers that lead others.
 *
 * @param led The followers, each behind all that leads it.
 * @param values The rig at one pose, with every follower where its law has it.
 * @param radii How far a leading coordinate can be from its value there. Those of the followers are not read.
 * @returns Bounds the changes for the greatest change of each leading coordinate.
 */
export function prepareLedBounds(
  rig: IAutoMovieResolvedRig,
  led: readonly ILedCoordinate[],
  values: Float64Array,
  radii: Float64Array,
): { readonly radii: Float64Array; readonly change: (sizes: Float64Array) => ILedChange } {
  const reached: Float64Array = Float64Array.from(radii);
  const sizeOf = (leaders: readonly number[], numbers: Float64Array): number =>
    leaders.reduce((sum, one) => AutoMovieGeometryMath.hypot(sum, numbers[one]!), 0);
  const follow = (
    { coupling, follower, leaders }: ILedCoordinate,
    first: Float64Array,
    second: Float64Array,
  ): void => {
    const speed: number = sizeOf(leaders, first);
    if (speed === 0) {
      first[follower] = 0;
      second[follower] = 0;
      return;
    }
    const read = (leader: number): INumberRates => {
      const value: number = values[leader]!;
      const radius: number = reached[leader]!;
      const bend: number = second[leader]!;
      return {
        begin: value, least: value - radius, greatest: value + radius,
        rates: Float64Array.of(Math.abs(value) + radius, first[leader]!, bend === Infinity ? 0 : bend, 0, 0),
      };
    };
    // At this speed the leaders come from the pose to every value that they can reach.
    const law: Float64Array = lawVariation(rig, coupling, follower, read, sizeOf(leaders, reached) / speed)!;
    first[follower] = law[1]!;
    second[follower] = leaders.some((leader) => second[leader] === Infinity) ? Infinity : law[2]!;
  };
  // A follower can lead another one, so its reach is found before that one reads it.
  const scratch: Float64Array = new Float64Array(values.length);
  for (const one of led) {
    follow(one, reached, scratch);
    scratch.fill(0);
  }
  return {
    radii: reached,
    change: (sizes) => {
      const first: Float64Array = Float64Array.from(sizes);
      const second: Float64Array = new Float64Array(sizes.length);
      for (const one of led) follow(one, first, second);
      return { first, second };
    },
  };
}
