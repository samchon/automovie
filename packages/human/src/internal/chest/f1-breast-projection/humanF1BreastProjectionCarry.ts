import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftRelief,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import { humanF1BreastProjectionAdvance } from "./humanF1BreastProjectionAdvance";

export function humanF1BreastProjectionCarry(
  part: IAutoMovieViewPart,
  rail: number,
  advance: number,
): IAutoMovieViewPart {
  if (advance > 0) return humanF1BreastProjectionAdvance(part, advance);

  const first: number = part.stations[0]!;
  const root: number = first + rail;
  const hold: number = root + 0.72 * (part.stations.at(-1)! - root);
  const pitch: number = 2;
  const spans: number = Math.ceil((hold - first) / pitch) + 4;
  const rows: number = spans + 3;
  const start: number = hold - spans * pitch;
  const frame = part.axis.at(root);
  const axis: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieEngineSolidVector.cross(frame.v, frame.u),
  );
  const gain: number = advance * (pitch / (hold - root)) ** 3;
  // Two opposite periodic cubic windows add to one around the section.
  // The station controls reproduce the cubic carry and its two vanishing jets.
  const angular: readonly number[] = [0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0];
  const heights: number[] = Array.from({ length: rows }, (_, k): number[] => {
    const i: number = spans - k + 1;
    const value: number = k < 3 || k >= rows - 3 ? 0 : gain * (i ** 3 - i);
    return angular.map((weight): number => value * weight);
  }).flat();
  const reliefs: IAutoMovieLoftRelief[] = [0, Math.PI].map(
    (phase, k): IAutoMovieLoftRelief => ({
      name: `${part.name}.proximal.${k}`,
      stations: { start, end: hold },
      phases: { start: phase, end: phase },
      axis,
      rows,
      columns: angular.length,
      heights,
    }),
  );
  return { ...part, reliefs: [...(part.reliefs ?? []), ...reliefs] };
}
