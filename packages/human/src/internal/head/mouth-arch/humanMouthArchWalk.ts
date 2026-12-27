import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanMouthArch } from "../IHumanMouthArch";
import type { IHumanMouthArchPoint } from "./IHumanMouthArchPoint";
import type { IHumanMouthArchStep } from "./IHumanMouthArchStep";
import { humanMouthArchFrame } from "./humanMouthArchFrame";
import { humanMouthArchLine } from "./humanMouthArchLine";

/**
 * Places at nondecreasing distances from the midline along the curve parallel to an
 * arch, inset toward its inside; the arch's own curve for no inset. Walked along
 * chords, since the beta arch has no closed arc length. A length past the curve's
 * end continues along its end tangent, as an inset curve, shorter than the arch,
 * needs for a jaw whose widths fill the arch.
 *
 * @param accuracy Greatest distance between a chord and the curve, in the unit of
 *   the arch.
 */
export function humanMouthArchWalk(
  { width, depth }: IHumanMouthArch.IArch,
  lengths: readonly number[],
  inset: number,
  accuracy: number,
): IHumanMouthArchStep[] {
  const arch: IHumanMouthArch.IArch = { width, depth };
  const line: IHumanMouthArchPoint[] = humanMouthArchLine(
    arch,
    inset,
    accuracy,
  );
  let k: number = 0;
  let travelled: number = 0;
  return lengths.map((length: number): IHumanMouthArchStep => {
    for (; k + 1 < line.length; ++k) {
      const [from, to]: [IHumanMouthArchPoint, IHumanMouthArchPoint] = [line[k]!, line[k + 1]!];
      const [dl, dd]: [number, number] = [to.lateral - from.lateral, to.depth - from.depth];
      const chord: number = AutoMovieGeometryMath.hypot(dl, dd);
      if (travelled + chord < length) {
        travelled += chord;
        continue;
      }
      const share: number = chord > 0 ? (length - travelled) / chord : 0;
      return {
        ...humanMouthArchFrame(
          arch, from.origin + share * (to.origin - from.origin), inset,
        ),
        lateral: from.lateral + share * dl,
        depth: from.depth + share * dd,
      };
    }
    const { lateral, depth: ahead, along: [aside, onward], out }: IHumanMouthArchPoint = line[k]!;
    const past: number = length - travelled;
    return {
      lateral: lateral + past * aside,
      depth: ahead + past * onward,
      along: [aside, onward],
      out: [...out],
    };
  });
}
