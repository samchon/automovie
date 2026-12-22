import {
  AutoMovieGeometryUnitStepOperations as Ease,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IGaitStance } from "./IGaitStance";
import type { IGaitStep } from "./IGaitStep";
import type { IPressureSpan } from "./IPressureSpan";
import { placeLevel } from "./placeLevel";
import { soleHeading } from "./soleHeading";

/** One interval between two changes of support. */
interface IBearing {
  start: number;
  end: number;
  /** Where the root rests over each bearing foot. */
  points: readonly IAutoMovieVector3[];
}

/**
 * Lay the pressure of a sequence of steps under the root.
 *
 * It stands over the bearing foot, moves evenly to the next one while both
 * bear, and rests under the root before the first step and after the last.
 *
 * @param props.steps Steps ordered by `leave`, all within the plan.
 * @param props.root The root over one sole, in that sole's heading.
 * @param props.rest The root's place at the plan's end.
 */
export function layPressure(props: {
  entry: IGaitStance;
  steps: readonly IGaitStep[];
  seconds: number;
  root: IAutoMovieVector3;
  rest: IAutoMovieVector3;
}): IPressureSpan[] {
  const { entry, steps, seconds, root, rest } = props;
  const times: readonly number[] = [...new Set([
    0, ...steps.flatMap((step: IGaitStep): number[] => [step.leave, step.land]), seconds,
  ])].sort((a: number, b: number): number => a - b);
  const next: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
  const feet: Readonly<Record<AutoMovieHumanSide, readonly IGaitStep[]>> = {
    left: steps.filter((step: IGaitStep): boolean => step.side === "left"),
    right: steps.filter((step: IGaitStep): boolean => step.side === "right"),
  };
  function rests({ position, rotation }: IAutoMovieRigidTransform): IAutoMovieVector3 {
    return placeLevel(position, soleHeading({ position, rotation }), root).position;
  }
  // Where the root rests over a foot that stands or slides over an interval, or nothing in its swing.
  function over(side: AutoMovieHumanSide, start: number, end: number): Record<"stands" | "slides", IAutoMovieVector3[]> {
    const own: readonly IGaitStep[] = feet[side];
    while (next[side] < own.length && own[next[side]]!.land <= start) ++next[side];
    const step: IGaitStep | undefined = own[next[side]];
    const from: IAutoMovieVector3 = rests(own[next[side] - 1]?.place ?? entry.feet[side]);
    if (!step || step.leave > start) return { stands: [from], slides: [] };
    if (!step.slide) return { stands: [], slides: [] };
    const share: number = ((start + end) / 2 - step.leave) / (step.land - step.leave);
    return { stands: [], slides: [V.prepareLerp(from, rests(step.place))(Ease.smootherstep(share))] };
  }
  const bearings: readonly IBearing[] = times.slice(1).map((end: number, k: number): IBearing => {
    const start: number = times[k]!;
    const left: ReturnType<typeof over> = over("left", start, end), right: ReturnType<typeof over> = over("right", start, end);
    // A sliding foot carries the body only where no other foot stands.
    const stands: IAutoMovieVector3[] = [...left.stands, ...right.stands];
    return { start, end, points: stands.length ? stands : [...left.slides, ...right.slides] };
  });
  // A support of both feet opens and closes on the single support beside it.
  function side(k: number, beside: number): IAutoMovieVector3 {
    const points: readonly IAutoMovieVector3[] = bearings[k]!.points;
    if (points.length === 2 && beside < 0) return entry.root.position;
    if (points.length === 2 && beside >= bearings.length) return rest;
    if (points.length === 2 && bearings[beside]!.points.length === 1) return bearings[beside]!.points[0]!;
    return V.mean(points);
  }
  return bearings.map((bearing: IBearing, k: number): IPressureSpan => {
    const flight: boolean = bearing.points.length === 0;
    if (flight) return { ...span(bearing), from: side(k - 1, k), to: side(k + 1, k), flight };
    if (bearing.points.length === 2 && k === 0)
      return { ...span(bearing), from: entry.root.position, to: entry.root.position, flight };
    if (bearing.points.length === 2 && k === bearings.length - 1)
      return { ...span(bearing), from: rest, to: rest, flight };
    return { ...span(bearing), from: side(k, k - 1), to: side(k, k + 1), flight };
  });
}

function span(bearing: IBearing): Pick<IPressureSpan, "start" | "end"> {
  return { start: bearing.start, end: bearing.end };
}
