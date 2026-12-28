import type { IHumanTongueSection } from "./IHumanTongueSection";

/**
 * The tongue's section at a share of its length: linear between the sections
 * on either side, and closing as a round end between an end's point and the
 * section beside it.
 *
 * @param sections The sections by increasing share (`humanTongueSections`).
 * @param share Share of the length from the back (0) to the tip (1).
 * @returns The section at `share`.
 */
export function readHumanTongueSection(
  sections: readonly IHumanTongueSection[],
  share: number,
): IHumanTongueSection {
  const first: IHumanTongueSection = sections[0]!;
  const last: IHumanTongueSection = sections.at(-1)!;
  if (share <= first.share) return { ...first, share };
  if (share >= last.share) return { ...last, share };
  let low: number = 0;
  let high: number = sections.length - 1;
  let a: IHumanTongueSection = first;
  let b: IHumanTongueSection = last;
  // Estimate the interval by its share of the tongue. Check that knot and
  // its neighbour, then bisect if the actual spacing differs farther.
  let guess: number = Math.min(high - 1, Math.ceil(share * high));
  for (let probe: number = 0; high - low > 1; ++probe) {
    const mid: number = probe < 2 && guess > low && guess < high
      ? guess
      : low + Math.floor((high - low) / 2);
    const section: IHumanTongueSection = sections[mid]!;
    if (section.share < share) {
      low = mid;
      a = section;
      guess = mid + 1;
    } else {
      high = mid;
      b = section;
      guess = mid - 1;
    }
  }
  const t: number = (share - a.share) / (b.share - a.share);
  // An end's point has no extent, so its neighbour closes as a round over it.
  const [before, after]: [number, number] =
    a.half === 0
      ? [0, Math.sqrt(t * (2 - t))]
      : b.half === 0
        ? [Math.sqrt(1 - t * t), 0]
        : [1 - t, t];
  return {
    share,
    centre: a.centre + t * (b.centre - a.centre),
    up: before * a.up + after * b.up,
    down: before * a.down + after * b.down,
    half: before * a.half + after * b.half,
  };
}
