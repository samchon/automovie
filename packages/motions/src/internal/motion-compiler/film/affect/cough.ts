import { COUGH_SIZES } from "./COUGH_SIZES";
import type { IAffectKey } from "./IAffectKey";
import type { IAffectPulse } from "./IAffectPulse";
import type { IAffectShape } from "./IAffectShape";

/**
 * Three sharp trunk flexions half a second apart, the next two smaller by the
 * air each expels (53.2, 28.5 and 18.8 %, Harris and Lawson 1968).
 */
export function cough({ length }: IAffectShape): readonly IAffectPulse[] {
  const keys: readonly IAffectKey[] = COUGH_SIZES.flatMap(
    (size: number, i: number): IAffectKey[] => [
      [0.1 + 0.5 * i, 0],
      [0.22 + 0.5 * i, size],
    ],
  );
  return [
    {
      angles: [
        ["chest", [10, 0, 0]],
        ["spine", [4, 0, 0]],
        ["head", [8, 0, 0]],
      ],
      keys: [
        ...keys.filter(([time]: IAffectKey): boolean => time < length),
        [length, 0],
      ],
    },
  ];
}
