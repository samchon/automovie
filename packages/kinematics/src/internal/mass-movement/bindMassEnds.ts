import type { ILevelGroup } from "./ILevelGroup";
import type { IMassJump } from "./IMassJump";
import type { IMassLevelProgram } from "./IMassLevelProgram";
import type { IMassPiece } from "./IMassPiece";
import type { IMassPress } from "./IMassPress";
import type { IMassRepeat } from "./IMassRepeat";
import type { IMassRow } from "./IMassRow";
import type { IMassSize } from "./IMassSize";
import { equalMassRow as equal } from "./equalMassRow";
import { jumpMassState } from "./jumpMassState";
import { readPolynomial } from "./readPolynomial";
import { repeatMassPlace } from "./repeatMassPlace";

const AXES = [
  ["x", 0],
  ["z", 1],
] as const;

/**
 * State what the level movement has to be at its begin and at its end.
 *
 * Both are the asked states, or for a movement that repeats the one is the other moved on.
 * A free end over contacts has to be one from which the mass can come to rest. With
 * `w^2 = carry / arm` the part `x + v / w` of the movement grows without end unless the
 * load presses at `(carry (x + v / w) + aside) / press` from then on, so that place has to
 * be inside the last region. A mass that hangs swings and needs no such row.
 *
 * @reference Koolen, de Boer, Rebula, Goswami and Pratt, Capturability-based analysis and
 *   control of legged locomotion, International Journal of Robotics Research 31(9), 2012:
 *   the place `x + v / w` has to be where the contacts can press. Forces from outside are
 *   added here.
 */
export function bindMassEnds(
  group: ILevelGroup,
  pieces: readonly IMassPiece[],
  bounds: readonly (readonly [IMassPress, IMassPress] | null)[],
  presses: IMassLevelProgram["presses"],
  { length, time }: IMassSize,
  tolerance: number,
): IMassRow[] {
  const { phases, start, end, repeats } = group;
  const [speed, fall]: readonly [number, number] = [
    length / time,
    length / (time * time),
  ];
  const rows: IMassRow[] = [];
  const entry: readonly IMassJump[] = AXES.map(([axis]) =>
    jumpMassState(phases[0]!, axis),
  );
  const [first, final]: readonly [IMassPiece, IMassPiece] = [
    pieces[0]!,
    pieces[pieces.length - 1]!,
  ];
  const [begun, ended] = [presses[0]!, presses[pieces.length - 1]!];
  const knot: number = 4 * pieces.length;
  const last = (curve: readonly number[]): number => readPolynomial(
    curve,
    final.length,
  );

  if (repeats) {
    const { turn, shift }: IMassRepeat = repeatMassPlace(group);
    const [a, b]: readonly [IMassJump, IMassJump] = [entry[0]!, entry[1]!];
    for (const [axis, number] of AXES) {
      const [x, z]: readonly [number, number] = turn[number];
      const to: number = knot + 2 * number;
      rows.push(
        equal(
          [
            [to, a.kept],
            [0, -x],
            [2, -z],
          ],
          a.kept * shift[number] - x * a.place - z * b.place,
          length,
        ),
      );
      rows.push(
        equal(
          [
            [to + 1, a.kept],
            [1, -x],
            [3, -z],
          ],
          -x * a.speed - z * b.speed,
          speed,
        ),
      );
      if (begun && ended && bounds[0]![0].joined)
        rows.push(equal([[ended[1] + number, 1], [begun[0], -x], [begun[0] + 1, -z]], shift[number] - last(final.drift[axis]), length));
    }
    return rows;
  }

  // Flights alone have nothing that could make up for the rounding of what was asked.
  const slack: number = pieces.every(({ bears }) => !bears) ? tolerance : 0;
  for (const [axis, number] of AXES) {
    const { kept, place, speed: gained, acceleration }: IMassJump = entry[number]!;
    const to: number = knot + 2 * number;
    rows.push(
      equal([[2 * number, 1]], kept * start.centre[axis] + place, length),
    );
    rows.push(
      equal([[2 * number + 1, 1]], kept * start.velocity[axis] + gained, speed),
    );
    if (start.acceleration && begun) {
      const over: number = 1 / first.arm[0]!;
      rows.push(
        equal(
          [
            [2 * number, first.carry[0]! * over],
            [begun[0] + number, -first.press[0]! * over],
          ],
          kept * start.acceleration[axis] + acceleration - first.aside[axis][0]! * over,
          fall,
        ),
      );
    }
    if (!end) continue;
    rows.push({
      on: [[to, 1]],
      lower: end.centre[axis] - slack,
      upper: end.centre[axis] + slack,
      unit: length,
      states: "end",
    });
    rows.push({
      on: [[to + 1, 1]],
      lower: end.velocity[axis] - slack / time,
      upper: end.velocity[axis] + slack / time,
      unit: speed,
      states: "speed",
    });
    if (end.acceleration && ended) {
      const over: number = 1 / last(final.arm);
      rows.push(
        equal(
          [
            [to, last(final.carry) * over],
            [ended[1] + number, -last(final.press) * over],
          ],
          end.acceleration[axis] - last(final.aside[axis]) * over,
          fall,
        ),
      );
    }
  }

  const [carry, press, arm]: readonly number[] = [
    last(final.carry),
    last(final.press),
    last(final.arm),
  ];
  if (!end && ended && carry! / arm! > 0 && press! > 0) {
    const [far, slow]: readonly [number, number] = [
      carry! / press!,
      Math.sqrt(arm! / carry!),
    ];
    const [x0, z0]: readonly number[] = (["x", "z"] as const).map(
      (axis) => last(final.drift[axis]) + last(final.aside[axis]) / press!,
    );
    for (const { x, z, most } of bounds[pieces.length - 1]![1].region.sides)
      rows.push({
        on: [[knot, x * far], [knot + 1, x * far * slow], [knot + 2, z * far], [knot + 3, z * far * slow]],
        lower: -Infinity, upper: most - x * x0! - z * z0!, unit: length, states: "region", piece: pieces.length - 1,
      });
  }
  return rows;
}
