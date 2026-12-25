import type { IPoseBox } from "./IPoseBox";

/**
 * The lines around a pose that hold for a step in one direction.
 *
 * At a dent a border allows what one of both sides allows. So the line of the side to which the
 * step goes is taken, and the step stays on that side.
 *
 * @param step The step, or `null` before one is known. No line of a dent is asked then.
 */
export function linesToward(
  { lines, dents }: IPoseBox,
  step: Float64Array | null,
): readonly IPoseBox.ILine[] {
  if (dents.length === 0) return lines;
  const omitted: Set<number> = new Set(
    step === null ? dents.flatMap(({ sides }): readonly number[] => sides) : [],
  );
  const stays: IPoseBox.ILine[] = [];
  if (step !== null)
    for (const { sides: [lower, higher], across } of dents) {
      const grows: boolean = across.reduce((sum: number, [unknown, factor]) => sum + factor * step[unknown]!, 0) >
        0;
      omitted.add(grows ? lower : higher);
      stays.push({
        terms: across.map(
          ([unknown, factor]) => [unknown, grows ? -factor : factor] as const,
        ),
        room: 0,
        limit: lines[lower]!.limit,
      });
    }
  return [
    ...lines.filter((_: IPoseBox.ILine, index: number): boolean => !omitted.has(index)),
    ...stays,
  ];
}
