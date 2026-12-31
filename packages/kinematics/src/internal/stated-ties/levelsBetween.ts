import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** The values of the rows to which the leader comes on its way from one value to another one, each round of them. */
export function levelsBetween(
  { rows, repeats }: IAutoMovieResolvedRig.IRows,
  from: number,
  to: number,
): ReadonlySet<number> {
  const [least, most]: readonly [number, number] = [
    Math.min(from, to),
    Math.max(from, to),
  ];
  const round: number = repeats ? rows[rows.length - 2]! - rows[0]! : 0;
  const levels: Set<number> = new Set();
  for (let row: number = 0; row < rows.length; row += 2) {
    const at: number = rows[row]!;
    const [first, last]: readonly [number, number] = round === 0
      ? [0, 0]
      : [Math.ceil((least - at) / round), Math.floor((most - at) / round)];
    for (let turn: number = first; turn <= last; ++turn) {
      const level: number = at + turn * round;
      if (level !== from && least <= level && level <= most) levels.add(level);
      if (turn + 1 === turn) break;
    }
  }
  return levels;
}
