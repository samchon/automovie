import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import { HUMAN_DIGIT_TURNS } from "./HUMAN_DIGIT_TURNS";
import type { IHumanLimbTube } from "./IHumanLimbTube";

/** Intervals along the foot, including both ends. */
const PLACES: number = 96;
/** The sole uses a five-degree grid. Also visit each drawn toe direction between its samples. */
const SOLE: readonly number[] = Array.from(
  { length: 36 },
  (_, i) => 180 + 5 * i,
);
const TOE: readonly number[] = [
  ...SOLE,
  ...HUMAN_DIGIT_TURNS.filter((angle) => angle >= 180 && !SOLE.includes(angle)),
];
/**
 * Stand a skin on the ground, the level of zero.
 *
 * The ground touches a skin from below on a line. The skin is moved straight up or down by the height of that line,
 * so what touched it stands on the ground and nothing lies under it. All points of an upright line move alike. The
 * breadths and lengths seen from above therefore stay, and a section across the way keeps its girth. The front of
 * the tube faces up.
 *
 * - `both`: the ground touches the skin on either side of the middle of the way, as it does a heel and a ball.
 * - `end`: the start of the way stays and the skin turns about it until the ground touches it before the end, as a toe
 *   turns about the head of its metatarsal. The start only rises where the skin would lie under the ground there.
 *
 * @param way Start and end of the way on which the skin rests, in millimetres: left, up and forward.
 */
export function standHumanTube(
  tube: IHumanLimbTube, [start, end]: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple], rest: "both" | "end",
): IHumanLimbTube {
  const ahead: AutoMovieVector3Tuple = V.unit([
    end[0] - start[0],
    0,
    end[2] - start[2],
  ])!;
  const from: AutoMovieVector3Tuple = rest === "both"
    ? V.scale(V.add(start, end), 1 / 2)
    : start;
  const along = (point: AutoMovieVector3Tuple): number => V.dot(
    V.sub(point, from),
    ahead,
  );
  const { from: first, to: last } = tube.reach;
  const turns = rest === "both" ? SOLE : TOE;
  const skin: readonly IPoint[] = Array.from(
    { length: (PLACES + 1) * turns.length },
    (_, i) => {
      const point = tube.at(
        first + (last - first) * Math.floor(i / turns.length) / PLACES,
        turns[i % turns.length]!,
      );
      return [along(point), point[1]];
    },
  );
  const touching: ILine = touchFromBelow(skin);
  let line: { readonly level: number; readonly behind: number; readonly before: number } =
    { level: touching.level, behind: touching.slope, before: touching.slope };
  if (rest === "end") {
    const level: number = Math.min(0, touching.level);
    const slopes = (side: 1 | -1): number[] => skin.filter(([way]) => side * way > ON).map(
      ([way, height]) => (height - level) / way,
    );
    line = {
      level,
      behind: slopes(-1).reduce((most, one) => Math.max(most, one), 0),
      before: slopes(1).reduce((least, one) => Math.min(least, one), Infinity),
    };
  }
  const { level, behind, before } = line;
  /** Way up at a point. It is the same before and after the move, which leaves the way along the foot. */
  const rise = (point: AutoMovieVector3Tuple): number => {
    const way: number = along(point);
    return -(level + (way < 0 ? behind : before) * way);
  };
  const move = (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
    point[0],
    point[1] + rise(point),
    point[2],
  ];
  const back = (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
    point[0],
    point[1] - rise(point),
    point[2],
  ];
  return {
    ...tube,
    frame: (place) => {
      const frame: IHumanRigFrame = tube.frame(place);
      return { ...frame, origin: move(frame.origin) };
    },
    at: (place, direction) => move(tube.at(place, direction)),
    placeOf: (point) => tube.placeOf(back(point)),
    bearing: (point, place) => tube.bearing(back(point), place),
    over: (point, place, contact) => tube.over(back(point), place, contact && ((skin, middle) =>
      contact(move(skin), middle && move(middle)))),
  };
}

/** A point this far under a line lies on it, in millimetres. */
const ON: number = 1e-9;

/** A point of the skin: its way along the foot and its height. */
type IPoint = readonly [way: number, height: number];

interface ILine {
  /** Height at the way of zero. */
  readonly level: number;
  readonly slope: number;
}

/** The line that touches points on both sides of the way of zero and has none under it. */
function touchFromBelow(skin: readonly IPoint[]): ILine {
  const lowest = (side: 1 | -1): IPoint =>
    skin.filter(([way]) => side * way > 0).reduce(
      (least, one) => (one[1] < least[1] ? one : least),
    );
  let [behind, before]: [IPoint, IPoint] = [lowest(-1), lowest(1)];
  // Each round takes the point farthest under the line, so the level falls until none is left.
  for (;;) {
    const slope: number = (before[1] - behind[1]) / (before[0] - behind[0]);
    const level: number = before[1] - slope * before[0];
    const under = ([way, height]: IPoint): number => height -
      level -
      slope * way;
    const next: IPoint = skin.reduce((least, one) => (under(one) < under(least)
      ? one
      : least));
    if (under(next) > -ON) return { level, slope };
    if (next[0] < 0) behind = next;
    else before = next;
  }
}
