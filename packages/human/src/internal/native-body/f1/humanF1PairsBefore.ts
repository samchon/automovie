/**
 * Whether the "mm" field at `f` starts a (u, v) pair: an even count of "mm"
 * fields runs up to it.
 */
export function humanF1PairsBefore(units: string[], f: number): boolean {
  let run: number = 0;
  for (let g: number = f - 1; g >= 0 && units[g] === "mm"; --g) ++run;
  return run % 2 === 0;
}
