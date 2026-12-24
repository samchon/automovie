import type { IHeldModel } from "./IHeldModel";
import type { IMassJump } from "./IMassJump";
import type { IMassRepeat } from "./IMassRepeat";
import type { IMassRow } from "./IMassRow";
import type { IMassSize } from "./IMassSize";
import { equalMassRow as equal } from "./equalMassRow";
import { jumpMassState } from "./jumpMassState";
import { repeatMassPlace } from "./repeatMassPlace";

const AXES = [
  ["x", 0],
  ["z", 1],
] as const;

/**
 * State what the level movement of a group has to be at its begin and at its end.
 *
 * Both are the asked states, or for a movement that repeats the one is the other moved on.
 * Behind a free end over contacts stands a rest in which the mass has to stop. It is cut off
 * from the answer, so what is asked of the end is only that it can stop.
 */
export function bindHeldEnds(
  { level: group, pieces, knots, pushes }: IHeldModel.IGroup,
  { length, time }: IMassSize,
  tolerance: number,
): readonly IMassRow[] {
  const { phases, start, end, repeats } = group;
  const [speed, fall]: readonly [number, number] = [
    length / time,
    length / (time * time),
  ];
  const rows: IMassRow[] = [];
  const entry: readonly IMassJump[] = AXES.map(([axis]) =>
    jumpMassState(phases[0]!, axis),
  );
  const [from, to]: readonly [number, number] = [
    knots[0]!,
    knots[pieces.length]!,
  ];
  const [begun, ended] = [pushes[0], pushes[pieces.length - 1]];

  if (repeats) {
    const { turn, shift }: IMassRepeat = repeatMassPlace(group);
    const [a, b]: readonly [IMassJump, IMassJump] = [entry[0]!, entry[1]!];
    for (const [, number] of AXES) {
      const [x, z]: readonly [number, number] = turn[number];
      const last: number = to + 2 * number;
      rows.push(
        equal(
          [
            [last, a.kept],
            [from, -x],
            [from + 2, -z],
          ],
          a.kept * shift[number] - x * a.place - z * b.place,
          length,
        ),
      );
      rows.push(
        equal(
          [
            [last + 1, a.kept],
            [from + 1, -x],
            [from + 3, -z],
          ],
          -x * a.speed - z * b.speed,
          speed,
        ),
      );
      if (begun && ended && pieces[0]!.sides[0].joined)
        rows.push(equal([[ended[2 * number + 1]!, a.kept], [begun[0], -x], [begun[2], -z]], -x * a.acceleration - z * b.acceleration, fall));
    }
    return rows;
  }

  // Flights alone have nothing that could make up for the rounding of what was asked.
  const slack: number = pieces.every(({ bears }) => !bears) ? tolerance : 0;
  for (const [axis, number] of AXES) {
    const { kept, place, speed: gained, acceleration }: IMassJump = entry[number]!;
    const [first, last]: readonly [number, number] = [
      from + 2 * number,
      to + 2 * number,
    ];
    rows.push(equal([[first, 1]], kept * start.centre[axis] + place, length));
    rows.push(
      equal([[first + 1, 1]], kept * start.velocity[axis] + gained, speed),
    );
    if (start.acceleration && begun)
      rows.push(equal([[begun[2 * number]!, 1]], kept * start.acceleration[axis] + acceleration, fall));
    if (end) {
      rows.push({
        on: [[last, 1]],
        lower: end.centre[axis] - slack,
        upper: end.centre[axis] + slack,
        unit: length,
        states: "end",
      });
      rows.push({
        on: [[last + 1, 1]],
        lower: end.velocity[axis] - slack / time,
        upper: end.velocity[axis] + slack / time,
        unit: speed,
        states: "speed",
      });
      if (end.acceleration && ended)
        rows.push(equal([[ended[2 * number + 1]!, 1]], end.acceleration[axis], fall));
    } else if (pieces[pieces.length - 1]!.rest && ended) {
      rows.push({ ...equal([[last + 1, 1]], 0, speed), states: "speed" });
      rows.push(equal([[ended[2 * number + 1]!, 1]], 0, fall));
    }
  }
  return rows;
}
