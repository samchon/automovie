import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanPickedHairRoots } from "./IHumanPickedHairRoots";

/**
 * Give every follicle that is drawn those that it stands for.
 *
 * Each follicle that is left out goes to the nearest one that is drawn. Follicles stand
 * more evenly than chance would put them, so clipped hair laid at places of chance around
 * the drawn ones shows clumps and bare spots.
 *
 * @param roots Follicles of the whole scalp.
 * @param picked Those that are drawn.
 */
export function gatherHumanHairRoots(
  roots: IHumanHairRoots,
  picked: IHumanPickedHairRoots,
): IHumanPickedHairRoots {
  const low: number[] = [Infinity, Infinity, Infinity];
  const high: number[] = [-Infinity, -Infinity, -Infinity];
  for (let i: number = 0; i < 3 * roots.count; ++i) {
    low[i % 3] = Math.min(low[i % 3]!, roots.positions[i]!);
    high[i % 3] = Math.max(high[i % 3]!, roots.positions[i]!);
  }
  const size: number = Math.max(...low.map((from: number, axis: number): number => high[axis]! - from));
  // A scalp is a surface, so cells of this breadth hold about one drawn follicle each.
  const side: number = Math.max(1, Math.ceil(Math.sqrt(picked.count)));
  const cell: number = size / side || 1;
  const bin = (value: number, axis: number): number => Math.min(side - 1, Math.floor((value - low[axis]!) / cell));
  const cells: Map<number, number[]> = new Map();
  for (let i: number = 0; i < picked.count; ++i) {
    const key: number = keyOf(
      bin(picked.positions[3 * i]!, 0), bin(picked.positions[3 * i + 1]!, 1), bin(picked.positions[3 * i + 2]!, 2),
    );
    const held: number[] | undefined = cells.get(key);
    if (held === undefined) cells.set(key, [i]);
    else held.push(i);
  }

  const others: number[][] = Array.from({ length: picked.count }, (): number[] => []);
  for (let root: number = 0; root < roots.count; ++root) {
    const [x, y, z]: number[] = [0, 1, 2].map((axis: number): number => roots.positions[3 * root + axis]!);
    const [i, j, k]: number[] = [bin(x!, 0), bin(y!, 1), bin(z!, 2)];
    let nearest: number = -1;
    let least: number = Infinity;
    // Cells one step farther out hold nothing nearer than the steps between.
    for (let ring: number = 0; ring <= side && least > ((ring - 1) * cell) ** 2; ++ring)
      for (let a: number = Math.max(0, i! - ring); a <= Math.min(side - 1, i! + ring); ++a)
        for (let b: number = Math.max(0, j! - ring); b <= Math.min(side - 1, j! + ring); ++b)
          for (let c: number = Math.max(0, k! - ring); c <= Math.min(side - 1, k! + ring); ++c) {
            if (Math.max(Math.abs(a - i!), Math.abs(b - j!), Math.abs(c - k!)) !== ring) continue;
            for (const at of cells.get(keyOf(a, b, c)) ?? []) {
              const away: number = (picked.positions[3 * at]! - x!) ** 2 +
                (picked.positions[3 * at + 1]! - y!) ** 2 + (picked.positions[3 * at + 2]! - z!) ** 2;
              if (away >= least) continue;
              least = away;
              nearest = at;
            }
          }
    // One that is drawn itself lies at no distance.
    if (least > 0) others[nearest]!.push(x!, y!, z!);
  }
  return { ...picked, others };

  function keyOf(a: number, b: number, c: number): number {
    return a + side * (b + side * c);
  }
}
