import type { IAutoMovieMotionHumanArmPlanned } from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_STEP } from "./HUMAN_ARM_TRAJECTORY_STEP";

/**
 * A span's frame grid, seconds: the span's four instants and its knots
 * (`ISpan.knots`) inside it are instants of the grid, and each interval
 * between two of them is cut into equal pieces no longer than `STEP`, so a
 * constrained instant is a waypoint, as trajopt imposes a pose term at a
 * timestep (github.com/joschu/trajopt, `src/trajopt/problem_description.cpp`,
 * pose terms with a `timestep`; Schulman et al. 2014, IJRR 33:1251, section
 * VII-B). With no knots it is the phrases' own grid.
 * Parameter span: The span, with its knots.
 * Returns: The grid, ascending, from the start to the end.
 */
export function humanArmTrajectoryGrid(span: IAutoMovieMotionHumanArmPlanned.ISpan): number[] {
  const breaks: number[] = [span.start];
  for (const t of [
    span.ready,
    span.relax,
    ...(span.knots ?? []),
    span.end,
  ].sort((a: number, b: number): number => a - b))
    if (t > breaks.at(-1)! + 1e-9 && t <= span.end) breaks.push(t);
  const times: number[] = [];
  for (let i: number = 1; i < breaks.length; ++i) {
    const start: number = breaks[i - 1]!;
    const end: number = breaks[i]!;
    const pieces: number = Math.max(
      1,
      Math.ceil((end - start) / HUMAN_ARM_TRAJECTORY_STEP - 1e-9),
    );
    for (let j: number = 0; j < pieces; ++j)
      times.push(start + ((end - start) * j) / pieces);
  }
  times.push(span.end);
  return times;
}
