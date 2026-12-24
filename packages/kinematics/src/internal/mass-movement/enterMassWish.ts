import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelFrame } from "./ILevelFrame";
import type { ILevelWish } from "./ILevelWish";

const NONE: Vector = { x: 0, y: 0, z: 0 };
const [X, UP, Z]: readonly [Vector, Vector, Vector] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/**
 * Tell a wish in level axes.
 *
 * The height is found before the level places. So where the wanted directions tell it together,
 * it is told apart, and what is left of them is level.
 *
 * @param turn Turns vectors.
 * @param set Turns places.
 */
export function enterMassWish(
  { along, second, rank, weight }: AutoMovieKinematicsMassMovement.IWish,
  turn: ILevelFrame,
  set: ILevelFrame,
): ILevelWish {
  const origin: Vector = set.enter(NONE);
  const lines: readonly ILevelWish.ILine[] = along.map(
    ({ direction, place }) => {
      const way: Vector = turn.enter(direction);
      return { ...way, value: place + V.dot(way, origin) };
    },
  );
  const own = { second, rank, weight, lead: null };
  const reached: Vector = lines.reduce(
    (sum: Vector, line) => V.addScaled(sum, line, line.y),
    NONE,
  );
  if (V.distance(reached, UP) > ROUNDING)
    return { ...own, height: null, lines: lines.map((line) => (Math.abs(line.y) > ROUNDING ? line : { ...line, y: 0 })) };

  // The directions stand at right angles, so any one that they span has its place as their sum.
  const tell = (axis: Vector): number => lines.reduce(
    (sum, line) => sum + V.dot(line, axis) * line.value,
    0,
  );
  const levels: readonly Vector[] = lines.length > 2
    ? [X, Z]
    : lines.length > 1
      ? [levelOf(lines)]
      : [];
  return {
    ...own,
    height: tell(UP),
    lines: levels.map((axis) => ({ ...axis, value: tell(axis) })),
  };
}

/** Sine of an angle that comes from rounding alone. */
const ROUNDING: number = 1e-9;

/** The level direction that two directions span whose plane is upright. */
function levelOf(lines: readonly Vector[]): Vector {
  const size = ({ x, z }: Vector): number => Math.sqrt(x * x + z * z);
  const most: Vector = lines.reduce((best, one) => (size(one) > size(best)
    ? one
    : best));
  return { x: most.x / size(most), y: 0, z: most.z / size(most) };
}
