import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import type { AutoMovieEngineDistalTwistSwivelRange } from "../../kinematics/AutoMovieEngineDistalTwistSwivelRange";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";

/**
 * Prepare the arc of swivels around a given one over which a chain whose mid segment
 * twists distally (an arm) takes a requested end rotation: outside the arcs its
 * end joint's box refuses (`distalEndSwivelArcs`) and where the twist the
 * rotation leaves the mid segment lies inside its range
 * (`AutoMovieEngineDistalTwistSwivelRange`).
 *
 * The admitted swivels are a union of intervals whose ends are the refused
 * arcs' ends and the twist range's breakpoints (Tolani, Goswami and Badler
 * 2000, section 3.2.4: each limit maps to an interval of the swivel), so the
 * interval holding the swivel ends, either way, at the first of those ends past
 * which admission fails, each tested a step of `APART` beyond itself as
 * `distalEndSwivelNearest` tests them. A continued fit follows the interval
 * that overlaps the one its seed was admitted in: the same connected interval,
 * moved by the target.
 *
 * A swivel known only to a resolution (a fit's answer, refined to
 * `hingedArmSwivel.RESOLUTION`) lies in the interval of the admitted swivel
 * nearest it (`distalEndSwivelNearest`) where that one is within the
 * resolution, the interval then widened to hold it: the fit cannot tell the two
 * apart, so an answer on an interval's end, a rounding or a refinement step
 * outside it, keeps the interval it was found in.
 * Parameter arcs: The swivels the end joint's box refuses, merged
 * (`swivelArcs.union`), or every swivel.
 * Parameter range: The twist range's breakpoints and admission; null when that
 * analysis does not apply, the box alone then deciding.
 * Parameter resolution: How far the swivel is known to, degrees; 0 when absent.
 * Returns: A reader of the interval around a swivel, degrees in the swivel's own
 * turn, a full turn centred on it when nothing bounds it; null when no swivel
 * within the resolution is admitted.
 */
export function prepareDistalEndSwivelAdmitted(
  arcs: readonly IAutoMovieSwivelArcs.IArc[] | "all",
  range: AutoMovieEngineDistalTwistSwivelRange.IRange | null,
  resolution: number = 0,
): (swivel: number) => IAutoMovieSwivelArcs.IArc | null {
  if (arcs === "all") return (): null => null;
  const nearest: (swivel: number) => number | null =
    AutoMovieEngineKinematics.prepareDistalEndSwivelNearest(arcs, range);
  // A hoisted function declaration does not see the narrowing above.
  const refusals: readonly IAutoMovieSwivelArcs.IArc[] = arcs;
  function admitted(at: number): boolean {
    const turned: number = at - 360 * Math.floor(at / 360);
    let refused: boolean = false;
    for (const arc of refusals)
      refused ||= arc.from < turned && turned < arc.to;
    return !refused && (range === null || range.admits(at));
  }
  const ends: readonly number[] = [
    ...arcs.flatMap((arc: IAutoMovieSwivelArcs.IArc): number[] => [
      arc.from,
      arc.to,
    ]),
    ...(range === null ? [] : range.breaks),
  ];
  return (swivel: number): IAutoMovieSwivelArcs.IArc | null => {
    // The admitted swivel the interval is read around: the swivel itself, or
    // the admitted one nearest it within the resolution.
    let around: number = swivel;
    if (!admitted(swivel)) {
      const close: number | null = nearest(swivel);
      if (close === null || !admitted(close)) return null;
      const turn: number = close - swivel;
      const offset: number = turn - 360 * Math.round(turn / 360);
      if (Math.abs(offset) > resolution) return null;
      around = swivel + offset;
    }

    // Each end, as an offset from that swivel within half a turn either way.
    let up: number = 180;
    let down: number = 180;
    for (const end of ends) {
      const turn: number = end - around;
      const offset: number = turn - 360 * Math.round(turn / 360);
      if (offset >= 0 && offset < up && !admitted(around + offset + APART))
        up = offset;
      if (offset <= 0 && -offset < down && !admitted(around + offset - APART))
        down = -offset;
    }
    return {
      from: Math.min(swivel, around - down),
      to: Math.max(swivel, around + up),
    };
  };
}

/**
 * How far past an end a swivel is tested, degrees: `distalEndSwivelNearest`'s
 * step, far above the closed form's rounding and far below the swivel's
 * resolution.
 */
const APART: number = 1e-6;
