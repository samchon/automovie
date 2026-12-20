import { AutoMovieCoreViewChain } from "@automovie/core";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieHumanConicSection,
  IAutoMovieRootSearch,
  IAutoMovieViewChain,
} from "@automovie/interface";

import type { AutoMovieHumanNativeGirthClosure } from "../../../generation/body/measurement/AutoMovieHumanNativeGirthClosure";
import { humanConicSectionClamp } from "../../conic/conic-section/humanConicSectionClamp";
import { humanConicSectionPrepare } from "../../conic/conic-section/humanConicSectionPrepare";
import { certifyHumanMeasuredSection } from "../../conic/measured-section/certifyHumanMeasuredSection";
import { humanMeasuredSectionTape } from "../../conic/measured-section/humanMeasuredSectionTape";
import { isHumanMeasuredSection } from "../../conic/measured-section/isHumanMeasuredSection";
import { humanNativeGirthClosureShift } from "./humanNativeGirthClosureShift";
import { humanNativeGirthClosureTape } from "./humanNativeGirthClosureTape";

/**
 * The section closed on a girth: the fullness at which its taut tape measures `girth`, its extremes as given.
 *
 * @param values The section's field vector, its extremes already at the site's breadth and depth.
 * @param layout Its layout.
 * @param girth The published girth at the site, a taut tape's length, mm.
 */
export function humanNativeGirthClosureSolve(
  values: readonly number[],
  layout: IAutoMovieHumanConicSection.ILayout,
  girth: number,
): IClosed {
  if (!(girth >
    0))
    throw new Error("girth closure: the girth must be positive");
  // Past this shift every share stands at one of the model's bounds, whatever it was: the bracket holds every reachable section.
  const edge: number = humanConicSectionClamp(0);
  const limit: number = 2 * Math.log((1 - edge) / edge);
  if (isHumanMeasuredSection(layout)) {
    const prepare: (
      fields: readonly number[],
    ) => IAutoMovieHumanConicSection.IChain =
      humanConicSectionPrepare(layout);
    let fields: readonly number[] = values;
    let section: IAutoMovieViewChain.ISection = AutoMovieCoreViewChain.of(
      prepare(fields).input,
    );
    let tape: number = measure();
    const initial: number = tape - girth;
    if (Math.abs(initial) <= 64 * Number.EPSILON * tape) return finish(0);

    // Use only the side of zero where a monotone tape can meet the target.
    // Illinois interpolation can stagnate on a flat saturation plateau.
    // Keep enough reads for bisection of the remaining bracket, which
    // takes at most 52 halvings for the initial width at this precision.
    const end: number = initial < 0 ? limit : -limit;
    const residual: number = read(end);
    if ((initial < 0 && residual < 0) || (initial > 0 && residual > 0))
      throw new Error("girth closure: the girth is outside the reachable range");
    if (residual === 0) return finish(end);
    const tolerance: number = Number.EPSILON * limit;
    let left: number = Math.min(0, end);
    let right: number = Math.max(0, end);
    let recoverable: number = limit * (1 << (MAX_READS - 52));
    const root: IAutoMovieRootSearch.ILimitedResult = AutoMovieGeometryMath.bracketedRootSearch(
      (x: number): number | null => {
        if (x === 0) return initial;
        if (x === end) return residual;
        recoverable /= 2;
        if (right - left > recoverable) return null;
        const value: number = read(x);
        if (value < 0) left = x;
        else right = x;
        return value;
      },
      left,
      right,
      tolerance,
      MAX_READS,
    );
    if (root.success) return finish(root.value);
    const boundary: number = AutoMovieGeometryMath.bracketedBisection(
      (x: number): boolean => read(x) < 0,
      left,
      right,
      tolerance,
    );
    read(boundary);
    return finish(boundary);

    function measure(): number {
      if (section.fault !== null)
        throw new Error("girth closure: the section is not admitted: " + section.fault);
      return humanMeasuredSectionTape(section);
    }

    function read(x: number): number {
      fields = humanNativeGirthClosureShift(values, layout, x);
      section = AutoMovieCoreViewChain.of(prepare(fields).input);
      tape = measure();
      return tape - girth;
    }

    function finish(fullness: number): IClosed {
      certifyHumanMeasuredSection(section, girth);
      return { fullness, values: fields, tape };
    }
  }
  const given: number = humanNativeGirthClosureTape(values, layout);
  if (given === girth) return { fullness: 0, values, tape: given };
  let [low, high]: [number, number] = [-limit, limit];
  const [least, most]: [number, number] = [
    humanNativeGirthClosureTape(
      humanNativeGirthClosureShift(values, layout, low),
      layout,
    ),
    humanNativeGirthClosureTape(
      humanNativeGirthClosureShift(values, layout, high),
      layout,
    ),
  ];
  if (girth < least || girth > most)
    throw new Error("girth closure: a girth of " + girth + " mm lies outside what these extremes can measure, " + least + " to " + most + " mm");
  for (let k: number = 0; k < MAX_READS; ++k) {
    const middle: number = (low + high) / 2;
    if (middle === low || middle === high) break;
    const trial: number[] = humanNativeGirthClosureShift(
      values,
      layout,
      middle,
    );
    const tape: number = humanNativeGirthClosureTape(trial, layout);
    if (tape < girth) low = middle;
    else high = middle;
  }
  const fullness: number = (low + high) / 2;
  const closed: number[] = humanNativeGirthClosureShift(
    values,
    layout,
    fullness,
  );
  return {
    fullness,
    values: closed,
    tape: humanNativeGirthClosureTape(closed, layout),
  };
}

type IClosed = AutoMovieHumanNativeGirthClosure.IClosed;

/**
 * Legacy work limit for the logit interval. A representable bracket may
 * stagnate sooner. The iteration count alone supplies no length guarantee.
 */
const MAX_READS: number = 60;
