import type { IAutoMovieHumanFootMalleolusBump } from "@automovie/interface";

/**
 * The net of a bump of a stated prominence.
 *
 * @param prominence The bump's greatest height, mm.
 */
export function humanFootMalleolusBumpOf(
  prominence: number,
): IAutoMovieHumanFootMalleolusBump.IBump {
  const gain: number = prominence / PEAK;

  return {
    rows: PROFILE.length,
    columns: PROFILE.length,
    heights: PROFILE.flatMap((r: number): number[] =>
      PROFILE.map((c: number): number => gain * r * c),
    ),
  };
}

/**
 * The one-dimensional profile of the net: three outer zeros each side. Convention.
 */
const PROFILE: readonly number[] = [0, 0, 0, 0.6, 1, 0.6, 0, 0, 0];

/**
 * The bump's peak after interpolation, over its centre value: measured on the loft's cubic over this profile.
 */
const PEAK: number = 0.75;
