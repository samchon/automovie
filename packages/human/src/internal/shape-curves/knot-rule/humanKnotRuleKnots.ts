import type { AutoMovieHumanKnotRule } from "../../../generation/AutoMovieHumanKnotRule";

type IInput = AutoMovieHumanKnotRule.IInput;

type IKnot = AutoMovieHumanKnotRule.IKnot;

/**
 * The knots of a family: its run ends, its sites and its outlines' extrema, thinned so no two stand closer than the form's scale.
 *
 * @param input The runs, sites, outlines and scale.
 *
 * @evidence contracts/development/implementation.md#principled-implementation An extremum of a smooth outline is bracketed where its difference over one step changes sign and placed by ternary search inside the two steps round it, where the outline has one extremum when the step is finer than its narrowest belly. Thinning keeps run ends first, then sites, then extrema in station order, and drops a candidate nearer a kept knot than `share` times the mean reach at the candidate.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One scan an outline, one thinning pass by rank.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No station is a stored number of a person; fewer than two run ends, unordered runs, a site outside the runs and nonpositive scale, share or step are refused.
 * @evidence contracts/development/common.md#meaningful-documentation States units, which knots are always kept and what the share is a share of.
 * @evidence contracts/development/implementation.md#efficient-algorithms Each outline is read once a step and `HALVINGS` times an extremum.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure rule coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one array.
 */
export function humanKnotRuleKnots(input: IInput): IKnot[] {
  if (input.runs.length < 2 || input.runs.some((s: number, k: number): boolean => k > 0 && s <= input.runs[k - 1]!)) throw new Error("knot rule: the run ends must be at least two, increasing");
  const [first, last]: [number, number] = [
    input.runs[0]!,
    input.runs.at(-1)!,
  ];
  if (input.share <= 0 || input.step <= 0) throw new Error("knot rule: the share and the step must be positive");
  if (input.sites.some((s: number): boolean => s < first || s > last)) throw new Error("knot rule: a site lies outside the runs");

  // Each outline's interior extrema: a sign change of its difference over one step, placed by ternary search on the two steps round it.
  const extrema: number[] = [];
  for (const outline of input.outlines) {
    let previous: number = outline(first + input.step) - outline(first);
    for (let s: number = first + input.step; s + input.step <= last; s += input.step) {
      const next: number = outline(s + input.step) - outline(s);
      if (previous !== 0 && next !== 0 && Math.sign(next) !== Math.sign(previous)) {
        const sign: number = previous > 0 ? 1 : -1;
        let [low, high]: [number, number] = [s - input.step, s + input.step];
        for (let k: number = 0; k < HALVINGS; ++k) {
          const [a, b]: [number, number] = [
            low + (high - low) / 3,
            high - (high - low) / 3,
          ];
          if (sign * outline(a) < sign * outline(b)) low = a;
          else high = b;
        }
        extrema.push((low + high) / 2);
      }
      if (next !== 0) previous = next;
    }
  }

  // Thinning by rank: run ends, then sites, then extrema; a candidate too near a kept knot is left out.
  const kept: IKnot[] = [];
  function offer(station: number, basis: IKnot["basis"], always: boolean): void {
    const scale: number = input.reach(station);
    if (scale <= 0) throw new Error("knot rule: the reach at " + station + " mm is not positive");
    if (kept.some((knot: IKnot): boolean => knot.station === station)) return;
    if (always || kept.every((knot: IKnot): boolean => Math.abs(knot.station - station) >= input.share * scale)) kept.push({ station, basis });
  }
  for (const s of input.runs) offer(s, "run", true);
  for (const s of [...input.sites].sort((a: number, b: number): number => a - b)) offer(s, "site", true);
  for (const s of extrema.sort((a: number, b: number): number => a - b)) offer(s, "extremum", false);
  return kept.sort((a: IKnot, b: IKnot): number => a.station - b.station);
}

/**
 * Thirds taken off an extremum's bracket: forty take a bracket of a few millimetres under 1e-6 mm. The search cannot place it finer
 * than the outline lets it: beside an extremum the values within `sqrt(2 eps f / |f''|)` of it are one double, a few thousandths of a
 * micrometre to a few micrometres for a body's outline, far under any knot's use.
 */
const HALVINGS: number = 40;
