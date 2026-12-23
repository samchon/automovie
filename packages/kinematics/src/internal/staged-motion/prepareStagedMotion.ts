import type { IAutoMovieStagedMotion } from "@automovie/interface";

import type { IPlayback } from "./IPlayback";
import { cutSections } from "./cutSections";
import { groupCurves } from "./groupCurves";

/**
 * Bring a sound motion into the order in which it is read.
 *
 * Everything that changes is known beforehand, so a reading only searches: once for the
 * section and once in each list of times.
 *
 * @param asked Which bodies the answer holds, by number. Their holders are computed too.
 */
export function prepareStagedMotion(motion: IAutoMovieStagedMotion, asked: readonly boolean[]): IPlayback {
  const computed: boolean[] = [...asked];
  const open: number[] = asked.flatMap((one, number) => (one ? [number] : []));
  for (const number of open)
    for (const placement of motion.bodies[number]!.placements)
      if (placement.type === "held" && !computed[placement.body]) {
        computed[placement.body] = true;
        open.push(placement.body);
      }

  const curves: Int32Array = new Int32Array(motion.curves.length).fill(-1);
  let size: number = 0;
  const lay = (curve: number): number => {
    if (curves[curve]! < 0) {
      curves[curve] = size;
      size += motion.curves[curve]!.width;
    }
    return curves[curve]!;
  };
  const numbers: [slot: number, value: number][] = [];
  const coordinates: readonly (Int32Array | null)[] = motion.bodies.map((body, number) => {
    if (!computed[number]) return null;
    for (const placement of body.placements) {
      lay(placement.place);
      lay(placement.attitude);
    }
    return body.coordinates.map((curve, index) => {
      if (curve >= 0) return lay(curve);
      numbers.push([size, body.still[index]!]);
      size += 1;
      return size - 1;
    });
  });
  const still: Float64Array = new Float64Array(size);
  for (const [slot, value] of numbers) still[slot] = value;
  const groups: IPlayback["groups"] = groupCurves(motion.curves, curves, still);
  return { motion, asked, groups, still, curves, coordinates, ...cutSections(motion, computed) };
}
