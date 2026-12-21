import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import type { HumanHandSketch } from "./HumanHandSketch";
import { buildHumanDigitWall } from "./buildHumanDigitWall";
import { buildHumanDistalWall } from "./buildHumanDistalWall";
import { humanDistalCalipers } from "./humanDistalCalipers";
import { placeHumanDistalSections } from "./placeHumanDistalSections";

/** Rebuild the local wall before web registration and fingertip closure. */
export function buildHumanHandSketches(
  path: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves">,
  sketch: {
    readonly indices: Readonly<Record<string, number>>;
    readonly rows: readonly HumanHandSketch[];
    readonly poleMm?: number;
  },
): ReturnType<typeof buildHumanDistalWall> {
  const sections = placeHumanDistalSections(path, sketch.indices,
    sketch.rows.map((row) => ({ at: row[0], ...humanDistalCalipers(row) })));
  return sketch.poleMm === undefined
    ? buildHumanDistalWall(sections, 100)
    : buildHumanDigitWall(sections, sketch.poleMm, 100);
}
