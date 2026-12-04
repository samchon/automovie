export function share(station: number, from: number, to: number, least: number): number {
  if (to <= from) throw new Error("groove fade: the narrowing needs a stretch to run over");
  if (least <= 0 || least > 1) throw new Error("groove fade: the remainder's width share lies in (0, 1]");
  const t: number = Math.min(1, Math.max(0, (station - from) / (to - from)));
  return 1 - (1 - least) * (10 * t ** 3 - 15 * t ** 4 + 6 * t ** 5);
}
