import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";


/**
 * Whether a returned frame's rows each hold three components.
 *
 * Bad returned data differ from a callback throwing its own error.
 */
export function finite(frame: IAutoMovieLoftSectionFrame): boolean {
  return [frame.origin, frame.u, frame.v].every(
    (row: number[]): boolean => row.length === 3,
  );
}
