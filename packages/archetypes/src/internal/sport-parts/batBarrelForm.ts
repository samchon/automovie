import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

type Measure = IStandingBodies.Measure;

/** A quarter of a round corner from its side to its top: shares outward and up. */
const QUARTER = [
  [1, 0],
  [0.9239, 0.3827],
  [0.7071, 0.7071],
  [0.3827, 0.9239],
  [0, 1],
] as const;

/** The barrel of a bat that turns round into its tip, whose middle is cupped out. */
export function batBarrelForm(size: {
  readonly length: Measure;
  readonly barrelLength: Measure;
  readonly tipLength: Measure;
  /** Radius of the full barrel and that at the tip. */
  readonly thick: Measure;
  readonly tip: Measure;
}): NonNullable<IAutoMoviePartLeaf["drawing"]> {
  const { length, barrelLength, tipLength, thick, tip } = size;
  return Sketch.revolve<string>([
    { x: thick, y: M.less(length, barrelLength) },
    ...QUARTER.map(([out, up]) => ({
      x: M.plus(tip, M.times(out, M.less(thick, tip))),
      y: M.plus(M.less(length, tipLength), M.times(up, tipLength)),
    })),
    { x: M.times(0.8, tip), y: length },
    { x: M.times(0.6, tip), y: M.less(length, M.times(0.3, tip)) },
    { x: 0, y: M.less(length, M.times(0.5, tip)) },
  ]);
}
