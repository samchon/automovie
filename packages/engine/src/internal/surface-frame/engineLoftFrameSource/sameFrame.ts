import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

/**
 * Whether copied layer data are exactly equal.
 *
 * An absent source jet differs from a supplied one.
 */
export function sameFrame(
  frame: IAutoMovieLoftSectionFrame | undefined,
  snapshot: IAutoMovieLoftSectionFrame,
): boolean {
  return (
    frame !== undefined &&
    frame.origin.every(
      (value: number, i: number): boolean => value === snapshot.origin[i],
    ) &&
    frame.u.every(
      (value: number, i: number): boolean => value === snapshot.u[i],
    ) &&
    frame.v.every(
      (value: number, i: number): boolean => value === snapshot.v[i],
    )
  );
}
