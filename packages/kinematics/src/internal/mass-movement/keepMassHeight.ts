import type { ILevelGroup } from "./ILevelGroup";
import type { IMassJump } from "./IMassJump";
import type { IMassSpan } from "./IMassSpan";
import { boundPhaseLift } from "./boundPhaseLift";
import { controlPolynomial } from "./controlPolynomial";
import { cutLevelCurve } from "./cutLevelCurve";
import { jumpMassState } from "./jumpMassState";
import { sumMassForces } from "./sumMassForces";

/**
 * Keep the height of a mass where nothing asks it to change.
 *
 * Without a flight, a vertical speed, a wished or an end height elsewhere, a height
 * beyond its bounds or a load that the contacts cannot give, no acceleration at all is
 * the least one, and nothing has to be solved.
 *
 * @param lever Size of the heights, metres.
 * @returns The spans with their height, or nothing where it has to change.
 */
export function keepMassHeight(
  group: ILevelGroup,
  spans: readonly IMassSpan[],
  lever: number,
  tolerance: number,
): IMassSpan[] | undefined {
  const { phases, start, end, wishes, base, repeats, gravity, turn, set } = group;
  const time: number = gravity > 0 ? Math.sqrt(lever / gravity) : 1;
  const near = (value: number, unit: number): boolean => Math.abs(value) <=
    PRECISION * unit;
  if (
    phases.some(({ bears }) => !bears) || !near(start.velocity.y, lever / time) ||
    !near(start.acceleration?.y ?? 0, gravity) || (repeats &&
      turn.enter(repeats.shift).y !== 0)
  ) return undefined;
  const heights: number[] = [];
  let height: number = start.centre.y;
  for (const phase of phases) {
    const jump: IMassJump = jumpMassState(phase, "y");
    height = jump.kept * height + jump.place;
    const [least, most]: readonly [number, number] = phase.source.heights ??
      [-Infinity, Infinity];
    if (
      !near(jump.speed, lever / time) ||
      !near(jump.acceleration, gravity) ||
      height < least ||
      height > most
    )
      return undefined;
    heights.push(height);
  }
  if (
    end &&
    !repeats &&
    !(near(end.centre.y - height, lever) &&
    near(end.velocity.y, lever / time) &&
    near(end.acceleration?.y ?? 0, gravity))
  )
    return undefined;
  for (const { second, height: wanted, lead } of wishes) {
    const y: number | null = wanted ?? lead;
    const phase: number = phases.findIndex(
      ({ source: { interval } }) => second < interval.end,
    );
    if (
      y !== null &&
      Math.abs(y - heights[phase < 0 ? phases.length - 1 : phase]!) > tolerance
    )
      return undefined;
  }
  for (const span of spans) {
    const { source: { mass } } = phases[span.phase]!;
    const bounds = boundPhaseLift(phases[span.phase]!, span, turn);
    const lift: readonly number[] = controlPolynomial(
      sumMassForces(group, span).all.y,
      span.end - span.begin,
      3,
    );
    if (lift.some((one, control) => {
      const [least, most] = (bounds[control] ?? bounds[0])!;
      return mass * gravity - one < least || mass * gravity - one > most;
    })) return undefined;
    if (
      base &&
      cutLevelCurve(base, span, turn, set).y.some((one, order) => order > 1 && one !== 0)
    )
      return undefined;
  }
  return spans.map((span) => ({ ...span, height: [heights[span.phase]!] }));
}

/** Precision of the solver, as a part of the size of a number. */
const PRECISION: number = 1e-9;
