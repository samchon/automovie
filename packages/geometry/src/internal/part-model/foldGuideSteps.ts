import type { IAutoMovieVector3 } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { cross, dot, length, subtract } from "../vectors/vector3";
import type { IGuideStep } from "./IGuideStep";

/** Maximum cross-product sine for two unit axes treated as parallel. */
const PARALLEL_SIN: number = weldDistance(1);

/**
 * Leave the steps of a way that part its two ends, each kind of travel once.
 *
 * Turns about one line and slides along one direction add up, also over steps that change
 * places with them, so a shaft of many bearings is one turn. A turn whose line passes
 * through an end moves nothing when no step stands between it and that end.
 *
 * @param from The end that the first step carries.
 * @param to The end that the last step carries.
 * @param near Distance within which a point lies on a line.
 */
export function foldGuideSteps(
  steps: readonly IGuideStep[],
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  near: number,
): readonly IGuideStep[] {
  const summed: IGuideStep[] = [];
  for (const step of steps) {
    let at: number = summed.length - 1;
    let relation: Relation = "apart";
    for (; at >= 0; --at) {
      relation = relate(summed[at]!, step, near);
      if (relation !== "apart") break;
    }
    if (relation === "one") summed[at] = add(summed[at]!, step);
    else summed.push(step);
  }
  const moving: readonly IGuideStep[] = summed.filter(
    ({ range: [least, most] }) => least !== 0 || most !== 0,
  );
  // Each pass reads its steps from the last to the first and gives them the other way round.
  return dropIdle(dropIdle(moving, to, near), from, near);
}

/**
 * How two steps stand to each other: their travel is `one` number, they lead to the same
 * place `apart` in either order, or their order is `fixed`.
 */
type Relation = "one" | "apart" | "fixed";

/** Leave out each turn about a line through `point` that can stand last. */
function dropIdle(
  steps: readonly IGuideStep[],
  point: IAutoMovieVector3,
  near: number,
): readonly IGuideStep[] {
  const kept: IGuideStep[] = [];
  for (let i: number = steps.length - 1; i >= 0; --i) {
    const step: IGuideStep = steps[i]!;
    const idle: boolean =
      step.turns &&
      fromLine(step, point) <= near &&
      kept.every((later) => relate(step, later, near) !== "fixed");
    if (!idle) kept.push(step);
  }
  return kept;
}

function relate(a: IGuideStep, b: IGuideStep, near: number): Relation {
  const parallel: boolean = length(cross(a.axis, b.axis)) <= PARALLEL_SIN;
  if (!a.turns && !b.turns) return parallel ? "one" : "apart";
  if (!parallel) return "fixed";
  if (a.turns !== b.turns) return "apart";
  return fromLine(a, b.origin) <= near ? "one" : "fixed";
}

function add(a: IGuideStep, b: IGuideStep): IGuideStep {
  const [least, most]: readonly [number, number] =
    dot(a.axis, b.axis) > 0 ? b.range : [-b.range[1], -b.range[0]];
  return { ...a, range: [a.range[0] + least, a.range[1] + most] };
}

function fromLine({ origin, axis }: IGuideStep, point: IAutoMovieVector3): number {
  return length(cross(axis, subtract(point, origin)));
}
