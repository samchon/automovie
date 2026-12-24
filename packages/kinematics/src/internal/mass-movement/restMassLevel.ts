import type { ILevelGroup } from "./ILevelGroup";
import type { IMassJump } from "./IMassJump";
import type { IMassLevel } from "./IMassLevel";
import type { IMassPiece } from "./IMassPiece";
import type { IMassPress } from "./IMassPress";
import type { IMassStep } from "./IMassStep";
import { boundMassPress } from "./boundMassPress";
import { isConstantPolynomial } from "./isConstantPolynomial";
import { jumpMassState } from "./jumpMassState";
import { measureRegionReserve } from "./measureRegionReserve";
import { missLevelWish } from "./missLevelWish";
import { readPolynomial } from "./readPolynomial";

/** Rounding of a place that comes from a few products. */
const ROUNDING: number = 64 * Number.EPSILON;

/** The step of a mass that does not move. */
const STILL: IMassStep = {
  place: [1, 0, 0, 0],
  speed: [0, 0, 0, 0],
  placed: [0, 0],
  sped: [0, 0],
};

/**
 * Leave a mass where it is, if it rests and nothing asks it to move.
 *
 * No acceleration at all is the least one, so nothing has to be solved. It only has to
 * press inside the parts of its contacts that are pressed by habit.
 *
 * @returns Nothing where it has to move.
 */
export function restMassLevel(
  group: ILevelGroup,
  pieces: readonly IMassPiece[],
  tolerance: number,
): IMassLevel | undefined {
  const { phases, start, end, wishes, base, repeats } = group;
  if (base || repeats || pieces.some(({ bears }) => !bears)) return undefined;
  if (
    start.velocity.x ||
    start.velocity.z ||
    start.acceleration?.x ||
    start.acceleration?.z
  )
    return undefined;
  if (
    end &&
    (end.velocity.x ||
    end.velocity.z ||
    end.acceleration?.x ||
    end.acceleration?.z)
  )
    return undefined;
  if (
    !pieces.every(({ carry, press, aside, drift }) => [carry, press, aside.x, aside.z, drift.x, drift.z].every(isConstantPolynomial) && press[0]! > 0)
  )
    return undefined;
  const bounds: IMassLevel["bounds"] | null = boundMassPress(
    group,
    pieces,
    true,
    tolerance,
  );
  if (!bounds) return undefined;

  const states: number[][] = [];
  const presses: (readonly [readonly [number, number], readonly [number, number]])[] = [];
  let [x, z]: [number, number] = [start.centre.x, start.centre.z];
  for (const [index, { phase, carry, press, aside, drift }] of pieces.entries()) {
    if (phase !== pieces[index - 1]?.phase) {
      const [a, b]: readonly [IMassJump, IMassJump] = [
        jumpMassState(phases[phase]!, "x"),
        jumpMassState(phases[phase]!, "z"),
      ];
      if (a.speed || b.speed || a.acceleration || b.acceleration)
        return undefined;
      [x, z] = [a.kept * x + a.place, b.kept * z + b.place];
    }
    const pressed: readonly [number, number] = [
      (carry[0]! * x + aside.x[0]!) / press[0]!,
      (carry[0]! * z + aside.z[0]!) / press[0]!,
    ];
    const place = { x: pressed[0] + drift.x[0]!, z: pressed[1] + drift.z[0]! };
    if (
      bounds[index]!.some(({ region }: IMassPress) => measureRegionReserve(region, place, ROUNDING * (1 + Math.hypot(place.x, place.z))).reserve < 0)
    )
      return undefined;
    states.push([x, 0, z, 0]);
    presses.push([pressed, pressed]);
  }
  states.push([x, 0, z, 0]);
  if (
    end &&
    Math.hypot(end.centre.x - x, end.centre.z - z) > ROUNDING * (1 +
    Math.hypot(x, z))
  )
    return undefined;
  const last: IMassPiece = pieces[pieces.length - 1]!;
  for (const { second, lines } of wishes) {
    const index: number = pieces.findIndex(
      ({ begin, length }) => second < begin + length,
    );
    const state = states[index < 0 ? pieces.length : index]!;
    const y: number = index < 0
      ? readPolynomial(last.height, last.length)
      : readPolynomial(
          pieces[index]!.height,
          Math.max(0, second - pieces[index]!.begin),
        );
    if (
      missLevelWish({ height: null, lines }, { x: state[0]!, y, z: state[2]! }, tolerance).missed >
      tolerance
    )
      return undefined;
  }
  return {
    pieces,
    states,
    presses,
    bounds,
    steps: pieces.map(() => () => STILL),
  };
}
