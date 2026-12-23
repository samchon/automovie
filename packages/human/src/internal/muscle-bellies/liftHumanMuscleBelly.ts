import type { IHumanMuscleBelly } from "./IHumanMuscleBelly";
import { rampBetween } from "./rampBetween";
import { readHumanBellySection } from "./readHumanBellySection";

/** Least and greatest length of a slice of the belly, as shares of its rest. */
const STRETCH: readonly [number, number] = [0.55, 1.8];

/**
 * How much farther a belly reaches at each place along its segment when it
 * contracts with full effort.
 *
 * A slice of muscle keeps its volume, so its radius changes by
 * `sqrt(rest length / length)`. The slices draw together about the peak and
 * keep both ends. At a fixed place the lift is the radius of the slice that is
 * now there less the radius that was. A binomial mean over five places keeps a
 * change of slope from showing as a ridge.
 *
 * @param extent Half extents of the limb at a place, outward and forward, in
 *   metres.
 * @param slices Even steps from 0 to 1 to report at.
 * @returns The lift in metres at each of the `slices + 1` places.
 * @reference Humanoit ab8ca9cfab (MIT), `src/extremities/calf-fibres.js`,
 *   `fibre`. Left out: the travel of the whole belly along the bone by the pull
 *   of its tendon, which the source reads from the heel.
 */
export function liftHumanMuscleBelly(
  belly: IHumanMuscleBelly,
  extent: (at: number) => readonly [out: number, front: number],
  slices: number,
): Float64Array {
  const { sections, peak, contraction }: IHumanMuscleBelly = belly;
  const low: number = sections[0]!.at;
  const high: number = sections.at(-1)!.at;
  const radius: Float64Array = new Float64Array(slices + 1);
  const moved: Float64Array = new Float64Array(slices + 1);
  for (let i: number = 0; i <= slices; ++i) {
    const at: number = i / slices;
    const { width, depth }: IHumanMuscleBelly.ISection =
      readHumanBellySection(sections, at);
    const [out, front]: readonly [number, number] =
      extent(Math.min(high, Math.max(low, at)));
    radius[i] = Math.sqrt(out * front * width * depth);
    moved[i] =
      at +
      contraction *
        rampBetween(low, peak, at) *
        rampBetween(high, peak, at) *
        (peak - at);
  }
  const thick: Float64Array = radius.map((r: number, i: number): number => {
    const from: number = Math.max(0, i - 1);
    const to: number = Math.min(slices, i + 1);
    const stretch: number = ((moved[to]! - moved[from]!) * slices) / (to - from);
    return r / Math.sqrt(Math.min(STRETCH[1], Math.max(STRETCH[0], stretch)));
  });
  let j: number = 0;
  const lift: Float64Array = radius.map((r: number, i: number): number => {
    const at: number = i / slices;
    while (j < slices - 1 && moved[j + 1]! < at) ++j;
    const u: number = (at - moved[j]!) / (moved[j + 1]! - moved[j]!);
    return thick[j]! + u * (thick[j + 1]! - thick[j]!) - r;
  });
  const read = (i: number): number => lift[Math.min(slices, Math.max(0, i))]!;
  return lift.map(
    (own: number, i: number): number =>
      (read(i - 2) + 4 * read(i - 1) + 6 * own + 4 * read(i + 1) + read(i + 2)) / 16,
  );
}
