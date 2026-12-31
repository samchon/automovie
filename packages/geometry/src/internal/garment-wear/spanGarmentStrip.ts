import type { IGarmentStrip } from "./IGarmentStrip";

/**
 * Read how far a piece reaches round its part at each section.
 *
 * @param faces Draw vertices of its faces.
 * @param rowOf The section at a level, with its share of the way to the next.
 */
export function spanGarmentStrip(
  { draws, levels, ways }: Pick<IGarmentStrip, "draws" | "levels" | "ways">,
  faces: readonly number[],
  rowOf: (level: number) => number,
  count: number,
): Pick<IGarmentStrip, "least" | "most"> {
  const least: Float64Array = new Float64Array(count).fill(Infinity);
  const most: Float64Array = new Float64Array(count).fill(-Infinity);
  let some: boolean = false;
  for (let k: number = 0; k < faces.length; ++k) {
    const [a, b] = [faces[k]!, faces[k % 3 === 2 ? k - 2 : k + 1]!];
    const [from, to] = [rowOf(levels.get(a)!), rowOf(levels.get(b)!)];
    for (
      let row: number = Math.ceil(Math.min(from, to));
      row <= Math.max(from, to);
      ++row
    ) {
      const t: number = from === to ? 0 : (row - from) / (to - from);
      reach(row, ways.get(a)! + t * (ways.get(b)! - ways.get(a)!));
      if (from === to) reach(row, ways.get(b)!);
      some = true;
    }
  }
  // A piece that lies between two sections reaches as far at both.
  if (!some)
    for (const draw of draws) {
      const row: number = rowOf(levels.get(draw)!);
      reach(Math.floor(row), ways.get(draw)!);
      reach(Math.ceil(row), ways.get(draw)!);
    }
  return { least, most };

  function reach(row: number, way: number): void {
    least[row] = Math.min(least[row]!, way);
    most[row] = Math.max(most[row]!, way);
  }
}
