import type { IDetailForm } from "./IDetailForm";

/**
 * Rows of a meridian for equal grooves round a part, as in a ribbed grip, a knurl or a thread.
 *
 * @param from Where the first one begins, a share of the length.
 * @param to Where the last one ends.
 * @param floor The radius at their floors, a share of the part's.
 * @param crest The radius between them.
 */
export function grooves(
  from: number,
  to: number,
  count: number,
  floor: number,
  crest: number = 1,
): IDetailForm.Meridian {
  const pitch: number = (to - from) / count;
  return Array.from({ length: count }, (_, index): IDetailForm.Meridian => {
    const start: number = from + index * pitch;
    return [
      [crest, start],
      [floor, start + 0.25 * pitch],
      [floor, start + 0.45 * pitch],
      [crest, start + 0.7 * pitch],
    ];
  }).flat();
}
