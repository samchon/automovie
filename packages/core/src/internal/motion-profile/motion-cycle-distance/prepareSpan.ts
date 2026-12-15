import type {
  IAutoMovieMotionCycle,
  IAutoMovieSpeedProfile,
} from "@automovie/interface";

import { AutoMovieCoreKeyframeSearch } from "../../../math/optimization/AutoMovieCoreKeyframeSearch";
import type { IAffine as IMotionCycleDistanceAffine } from "./IAffine";
import type { IMark as IMotionCycleDistanceMark } from "./IMark";
import { prepareAffineTurns } from "./prepareAffineTurns";

/**
 * Bake each speed interval's integral and accumulated turns.
 *
 * Like Godot's Curve3D::_bake, sample from ordered breakpoints with one search.
 */
export function prepareSpan(
  strides: readonly IAutoMovieMotionCycle.IStride[],
  phase: IAutoMovieSpeedProfile.IPhase,
  piece: (speed: number) => IMotionCycleDistanceAffine,
  length: (speed: number) => number,
): (t: number) => number {
  const acceleration: number = phase.acceleration;
  const duration: number = phase.end - phase.start;
  if (duration <= 0) return (): number => 0;
  // A braking phase is anchored at its end, where `speed` is read.
  const start: number =
    phase.anchor === "end"
      ? phase.speed - acceleration * duration
      : phase.speed;
  if (acceleration === 0) {
    if (start === 0) return (): number => 0;
    const rate: number = start / length(start);
    return (t: number): number => (t <= 0 ? 0 : rate * t);
  }

  const end: number = Math.max(0, start + acceleration * duration);
  const direction: number = acceleration > 0 ? 1 : -1;
  const minimum: number = Math.min(start, end);
  const maximum: number = Math.max(start, end);
  const cuts: number[] = [start];
  for (let i: number = 0; i < strides.length; i++) {
    const row: number = direction > 0 ? i : strides.length - 1 - i;
    const speed: number = strides[row]!.speed;
    if (speed > minimum && speed < maximum) cuts.push(speed);
  }
  cuts.push(end);
  const marks: IMotionCycleDistanceMark[] = [];
  let turns: number = 0;
  for (let i: number = 0; i < cuts.length - 1; ++i) {
    const from: number = cuts[i]!;
    const to: number = cuts[i + 1]!;
    const before: number = turns;
    const integrate: (speed: number) => number = prepareAffineTurns(
      piece(from + (to - from) / 2),
      from,
      acceleration,
    );
    marks.push({
      orderedSpeed: direction * from,
      at: (speed: number): number => before + integrate(speed),
    });
    turns = before + integrate(to);
  }
  const locate: (speed: number) => number =
    AutoMovieCoreKeyframeSearch.prepareSegment(
      marks.length + 1,
      (index: number): number => marks[index]!.orderedSpeed,
      "next",
    );
  const total: number = turns;
  return (t: number): number => {
    if (t <= 0) return 0;
    if (t >= duration) return total;
    const speed: number = Math.max(0, start + acceleration * t);
    return marks[locate(direction * speed)]!.at(speed);
  };
}
