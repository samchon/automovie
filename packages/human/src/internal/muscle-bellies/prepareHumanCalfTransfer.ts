import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanMuscleBelly } from "./IHumanMuscleBelly";
import { liftHumanMuscleBelly } from "./liftHumanMuscleBelly";
import { readHumanBellySection } from "./readHumanBellySection";

/** Transfer one contracting belly's lift to successive skin points along the shin, in metres. */
export function prepareHumanCalfTransfer(belly: IHumanMuscleBelly): (point: IPoint) => number {
  const { sections, gain, flank } = belly;
  const low = sections[0]!.at;
  const high = sections.at(-1)!.at;
  let thickening: number | undefined;
  let section: IHumanMuscleBelly.ISection | undefined;
  return (point) => {
    if (point.at < low || point.at > high || point.edge === 0) return 0;
    thickening ??= 1 / Math.sqrt(1 - belly.contraction) - 1;
    if (thickening === 0) return 0;
    // A ring of skin may ask for the same section from either flank.
    // Share only an exact level, and only within this belly and this leg.
    if (point.at !== section?.at) section = readHumanBellySection(sections, point.at);
    const { out, front, width, depth } = section;
    const x = (point.a - out) / (width + 0.22);
    const z = (point.b - front) / (depth + 0.23);
    return point.edge *
      (gain + flank * point.a * point.a) *
      AutoMovieGeometryMath.exp(-0.77 * (x * x + z * z)) *
      liftHumanMuscleBelly(belly, point.extent, section, thickening);
  };
}

interface IPoint {
  readonly at: number;
  readonly a: number;
  readonly b: number;
  readonly extent: readonly [out: number, front: number];
  readonly edge: number;
}
