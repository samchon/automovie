import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { vectorAt } from "../frame-reading/vectorAt";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import type { IClipWay } from "./IClipWay";
import type { ILaidEnd } from "./ILaidEnd";
import { layClipEnds } from "./layClipEnds";
import { prepareClipEnds } from "./prepareClipEnds";
import { reduceClipKeys } from "./reduceClipKeys";

/**
 * The ways of the ends that keep their place and not their angles, with the fewest keys whose cubics stay within a
 * distance of those through all samples.
 *
 * @param rested The links of the rig in the compared pose.
 * @param firm Samples that are keys in any case.
 * @param findings Gets what is left out.
 * @param laid The ends at each sample.
 * @param distance Metres that the keys may miss.
 */
export function carryClipEnds(
  props: AutoMovieKinematicsClipFitting.IProps,
  links: readonly IClipLink[],
  compared: IClipFrame,
  frames: readonly IClipFrame[],
  rested: Float64Array,
  firm: readonly number[],
  findings: StagedFinding[],
  laid: readonly ILaidEnd[] =
    layClipEnds(prepareClipEnds(props, links, compared, rested, findings), frames, props.clip.loop === "repeat"),
  distance: number = props.tolerance.distance,
): readonly IClipWay[] {
  return laid.map(({ end: { end, from, frame }, rows, rates }): IClipWay => {
    const kept: readonly number[] = reduceClipKeys(firm, (one, other, at) => {
      const start: number = frames[one]!.time;
      const seconds: number = frames[other]!.time - start;
      const elapsed: number = frames[at]!.time - start;
      const f = rows[one]!;
      const fr = rates[one]!;
      const t = rows[other]!;
      const tr = rates[other]!;
      const target = rows[at]!;
      const u: number = seconds === 0 ? 0 : elapsed / seconds;
      const u2: number = u * u;
      const u3: number = u2 * u;
      const h00: number = 2 * u3 - 3 * u2 + 1;
      const h10: number = (u3 - 2 * u2 + u) * seconds;
      const h01: number = -2 * u3 + 3 * u2;
      const h11: number = (u3 - u2) * seconds;
      const dx: number = h00 * f[0]! + h10 * fr[0]! + h01 * t[0]! + h11 * tr[0]! - target[0]!;
      const dy: number = h00 * f[1]! + h10 * fr[1]! + h01 * t[1]! + h11 * tr[1]! - target[1]!;
      const dz: number = h00 * f[2]! + h10 * fr[2]! + h01 * t[2]! + h11 * tr[2]! - target[2]!;
      const miss: number = AutoMovieGeometryMath.hypot(dx, dy, dz);
      if (seconds === 0) return miss / distance;
      // Bound the continuous cubic difference on both incident subintervals via the
      // inner Bernstein control: sample error plus one third of the width times rate error.
      const chordBasis: number = (6 * u * (1 - u)) / seconds;
      const fromBasis: number = (1 - u) * (1 - 3 * u);
      const toBasis: number = u * (3 * u - 2);
      const atRate = rates[at]!;
      const dvx: number = chordBasis * (t[0]! - f[0]!) + fromBasis * fr[0]! + toBasis * tr[0]! - atRate[0]!;
      const dvy: number = chordBasis * (t[1]! - f[1]!) + fromBasis * fr[1]! + toBasis * tr[1]! - atRate[1]!;
      const dvz: number = chordBasis * (t[2]! - f[2]!) + fromBasis * fr[2]! + toBasis * tr[2]! - atRate[2]!;
      const width: number = Math.max(
        frames[at + 1]!.time - frames[at]!.time,
        frames[at]!.time - frames[at - 1]!.time,
      );
      return (miss + (width * AutoMovieGeometryMath.hypot(dvx, dvy, dvz)) / 3) / distance;
    });
    return {
      end,
      from,
      frame,
      keys: kept.map((index) => ({
        time: frames[index]!.time,
        place: vectorAt(rows[index]!, 0),
        velocity: vectorAt(rates[index]!, 0),
      })),
    };
  });
}
