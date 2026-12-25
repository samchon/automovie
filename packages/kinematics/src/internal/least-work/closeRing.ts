import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IRingView } from "./IRingView";
import type { RingPoint } from "./RingPoint";
import { lengthOf } from "./lengthOf";

/**
 * Close a ring by two of its coordinates in closed form.
 *
 * With two hinges the ring is a triangle of known sides. With a hinge and a slide it is a
 * line that meets a circle, and with two slides two lines that cross. The first two have
 * two answers. The one is taken that bends the ring as it is asked.
 *
 * @param first The one of the two that lies nearer to the first frame on the way around.
 * @param bend Which way to bend, or `null` for the way that the pose has.
 * @returns `null` when the ring cannot be closed.
 */
export function closeRing(
  { goal, end }: Pick<IRingView, "goal" | "end">,
  first: IRingView.IJoint,
  second: IRingView.IJoint,
  bend: number | null,
): IClosed | null {
  if (first.turn === 0 && second.turn === 0)
    return crossLines({ goal, end, joints: [first, second] });
  if (first.turn !== 0 && second.turn !== 0)
    return closeTriangle({ goal, end, joints: [first, second] }, bend);
  if (first.turn !== 0)
    return meetCircle({ goal, end, joints: [first, second] }, bend);
  // Seen from the second frame everything moves the other way, and the hinge comes first.
  const back = (
    { turn, shift: [x, y], ...one }: IRingView.IJoint,
  ): IRingView.IJoint => ({
    ...one,
    turn: -turn,
    shift: [-x, -y],
  });
  const closed: IClosed | null = meetCircle(
    { goal: end, end: goal, joints: [back(second), back(first)] },
    bend,
  );
  return closed === null
    ? null
    : { ...closed, changes: [closed.changes[1], closed.changes[0]] };
}

/** Two coordinates of a ring with what is there and what has to be met, seen from the first of them. */
interface IOpenRing {
  readonly goal: RingPoint;
  readonly end: RingPoint;
  readonly joints: readonly [first: IRingView.IJoint, second: IRingView.IJoint];
}

/** What two coordinates have to change by, or its opposite branch. */
interface IClosed {
  /** Change of the first and of the second one, each in its own unit. */
  readonly changes: readonly [first: number, second: number];

  /** Which way the ring bends, 0 when it lies straight and no way can be told. */
  readonly bend: number;
}

/** Share of a length by which rounding may miss the farthest place that a ring reaches. */
const ROUNDING: number = 1e-12;

function crossLines(
  { goal, end, joints: [{ shift: a }, { shift: b }] }: IOpenRing,
): IClosed | null {
  const [gap, whole]: readonly [RingPoint, number] = [
    between(end, goal),
    cross(a, b),
  ];
  return whole === 0
    ? null
    : {
        changes: [cross(gap, b) / whole, cross(a, gap) / whole],
        bend: Math.sign(whole),
      };
}

function closeTriangle(
  { goal, end, joints: [first, second] }: IOpenRing,
  bend: number | null,
): IClosed | null {
  const [near, far, way]: readonly RingPoint[] = [
    between(first.pivot, second.pivot),
    between(second.pivot, end),
    between(first.pivot, goal),
  ];
  const [a, b, c]: readonly number[] = [
    lengthOf(near!),
    lengthOf(far!),
    lengthOf(way!),
  ];
  const own: number = Math.sign(cross(near!, far!));
  if (a === 0 || c === 0) return null;
  const share: number = (a! * a! + c! * c! - b! * b!) / (2 * a! * c!);
  if (Math.abs(share) > 1 + ROUNDING) return null;
  const angle: number = AutoMovieGeometryMath.atan2(
    Math.sqrt(Math.max(0, 1 - share * share)),
    share,
  );
  // Bent to the left at the second hinge, that hinge lies to the right of the straight way.
  const direction: number = angleOf(way!) - (bend ?? own) * angle;
  const middle: RingPoint = [
    first.pivot[0] + a! * AutoMovieGeometryMath.cos(direction),
    first.pivot[1] + a! * AutoMovieGeometryMath.sin(direction),
  ];
  const turned: number = direction - angleOf(near!);
  return {
    changes: [
      turned / first.turn,
      (angleOf(between(middle, goal)) - angleOf(far!) - turned) / second.turn,
    ],
    bend: own,
  };
}

function meetCircle(
  { goal, end, joints: [hinge, slide] }: IOpenRing,
  bend: number | null,
): IClosed | null {
  const [from, way]: readonly [RingPoint, RingPoint] = [
    between(hinge.pivot, end),
    between(hinge.pivot, goal),
  ];
  const [x, y]: RingPoint = slide.shift;
  const size: number = x * x + y * y;
  const along: number = from[0] * x + from[1] * y;
  const own: number = Math.sign(along);
  const beside: number = cross(from, slide.shift);
  const square: number = size * (way[0] * way[0] + way[1] * way[1]);
  // What the circle leaves to go along the line, squared.
  const left: number = square - beside * beside;
  if (size === 0 || left < -ROUNDING * square) return null;
  const moved: number = ((bend ??
    own) * Math.sqrt(Math.max(0, left)) -
    along) /
    size;
  const turned: number = angleOf(way) -
    angleOf([from[0] + moved * x, from[1] + moved * y]);
  return { changes: [turned / hinge.turn, moved], bend: own };
}

function between([x, y]: RingPoint, [u, v]: RingPoint): RingPoint {
  return [u - x, v - y];
}

function cross([x, y]: RingPoint, [u, v]: RingPoint): number {
  return x * v - y * u;
}

function angleOf([x, y]: RingPoint): number {
  return AutoMovieGeometryMath.atan2(y, x);
}
