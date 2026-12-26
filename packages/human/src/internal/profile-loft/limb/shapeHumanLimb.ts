import { AutoMovieGeometryMath, AutoMovieGeometryNaturalSpline as Spline } from "@automovie/geometry";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import { HUMAN_WALL_CORNER } from "./HUMAN_WALL_CORNER";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import type { IHumanMound } from "./IHumanMound";
import { raiseHumanBust } from "./raiseHumanBust";
import { roundHumanLess } from "./roundHumanLess";

/** A swelling is nothing beyond this many of its spans: exp(-16) of a height is below a thousandth of a micrometre per millimetre. */
const SPANS: number = 4;

/**
 * Skin of a limb: an ellipse round the bones that carries the limb's swellings.
 * Behind the bones it can be flatter or deeper than before them.
 *
 * Natural splines carry the ellipse from station to station. A swelling adds
 * its height along the radius and fades out by Gauss's bell curve in both
 * directions, so its neighbours follow it smoothly. A free end closes round.
 *
 * @param radii Mean radius of the ellipse at each station, in millimetres.
 * @param heights Height of each swelling of the form, in millimetres.
 * @param mound The breasts, one on each side.
 */
export function shapeHumanLimb(
  { stations, swellings, reach: { round = [], even, wall } }: IHumanLimbForm, radii: readonly number[],
  heights: Readonly<Record<string, number>>, mound?: IHumanMound,
): IHumanLimbSkin {
  /** Runs through the stations that have a value of their own. */
  const line = (value: (station: IHumanLimbForm.IStation, radius: number) => number | null): IAutoMovieNaturalCubicSpline => {
    const [places, values]: [number[], number[]] = [[], []];
    stations.forEach((station, i) => {
      const own: number | null = value(station, radii[i]!);
      if (own === null) return;
      places.push(station.place);
      values.push(own);
    });
    if (!even) return Spline.create(places, values);
    // The same line in the mirror of its first point, which it therefore passes without a slope.
    const [first, ...rest]: number[] = places;
    return Spline.create([...rest.map((place) => 2 * first! - place).reverse(), ...places], [...values.slice(1).reverse(), ...values]);
  };
  const breadth: IAutoMovieNaturalCubicSpline = line(({ ratio, median }, radius) => (median?.alone ? null : 2 * radius / (1 + ratio)));
  const depth: IAutoMovieNaturalCubicSpline = line(({ ratio, median }, radius) => (median?.alone ? null : 2 * radius * ratio / (1 + ratio)));
  const square: IAutoMovieNaturalCubicSpline = line((station) => (station.median?.alone ? null : station.square));
  // The quarters meet on the axes, where neither of the two shows.
  const squareAhead: IAutoMovieNaturalCubicSpline = line((station) => (station.median?.alone ? null : station.squareAhead ?? station.square));
  const side: IAutoMovieNaturalCubicSpline = line((station, radius) => (station.median?.alone ? null : station.side * radius));
  const front: IAutoMovieNaturalCubicSpline = line((station, radius) => station.front * radius);
  // From the bone, so that it does not follow the middle of the ellipse.
  const behind: IAutoMovieNaturalCubicSpline = line((station, radius) =>
    (station.median?.behind === null ? null : (station.behind ?? 2 * station.ratio / (1 + station.ratio) - station.front) * radius));
  const lifts: [Pick<IHumanLimbForm.ISwelling, "place" | "direction" | "above" | "below" | "width">, number][] = [];
  for (const [name, swelling] of Object.entries(swellings)) {
    lifts.push([swelling, heights[name]!]);
    if (swelling.paired) lifts.push([{ ...swelling, direction: 180 - swelling.direction }, heights[name]!]);
  }
  let cachedPlace: number = Number.NaN;
  let cachedBreadth: number = 0;
  let cachedDepth: number = 0;
  let cachedBehind: number = 0;
  let cachedSquare: number = 0;
  let cachedSquareAhead: number = 0;
  let cachedClose: number = 1;
  let cachedMoundOff: number = 0;
  let cachedWall: number = 0;
  let activeCount: number = 0;
  const activeDir: Float64Array = new Float64Array(lifts.length);
  const activeWidth: Float64Array = new Float64Array(lifts.length);
  const activeAlong2: Float64Array = new Float64Array(lifts.length);
  const activeHeight: Float64Array = new Float64Array(lifts.length);

  const preparePlace = (place: number): void => {
    cachedPlace = place;
    cachedBreadth = Spline.evaluate(breadth, place);
    cachedDepth = Spline.evaluate(depth, place);
    cachedBehind = Spline.evaluate(behind, place) + Spline.evaluate(front, place);
    cachedSquare = Spline.evaluate(square, place);
    cachedSquareAhead = Spline.evaluate(squareAhead, place);
    let close: number = 1;
    for (let i: number = 0; i < round.length; ++i) close *= closeHumanLimb(round[i]!, place);
    cachedClose = close;
    cachedMoundOff = mound ? place - mound.place : 0;
    cachedWall = wall ? wayToWall(wall, place) - Spline.evaluate(side, place) : 0;
    let count: number = 0;
    for (let i: number = 0; i < lifts.length; ++i) {
      const [swelling, height] = lifts[i]!;
      const off: number = place - swelling.place;
      const along: number = off / (off < 0 ? swelling.above : swelling.below);
      if (along > SPANS || along < -SPANS) continue;
      activeDir[count] = swelling.direction;
      activeWidth[count] = swelling.width;
      activeAlong2[count] = along * along;
      activeHeight[count] = height;
      ++count;
    }
    activeCount = count;
  };

  return {
    middle: (place) => [Spline.evaluate(side, place), Spline.evaluate(front, place)],
    radius: (place, direction) => {
      if (!Object.is(place, cachedPlace)) preparePlace(place);
      const turn: number = direction * Math.PI / 180;
      const grid = Number.isInteger(direction) && direction >= 0 && direction < HUMAN_TAPE_DIRECTIONS.length && !Object.is(direction, -0)
        ? HUMAN_TAPE_DIRECTIONS[direction] : undefined;
      const sinTurn: number = grid?.sin ?? AutoMovieGeometryMath.sin(turn);
      const cosTurn: number = grid?.cos ?? AutoMovieGeometryMath.cos(turn);
      const half: number = sinTurn < 0 ? cachedBehind : cachedDepth;
      let radius: number = 1 / AutoMovieGeometryMath.hypot(cosTurn / cachedBreadth, sinTurn / half)
        * (1 + (sinTurn < 0 ? cachedSquare : cachedSquareAhead) * (grid?.square ?? (1 - AutoMovieGeometryMath.cos(4 * turn))) / 2);
      for (let i: number = 0; i < activeCount; ++i) {
        const roundOff: number = AutoMovieGeometryMath.shortestDegrees(direction - activeDir[i]!) / activeWidth[i]!;
        if (roundOff > SPANS || roundOff < -SPANS) continue;
        radius += activeHeight[i]! * AutoMovieGeometryMath.exp(-activeAlong2[i]! - roundOff * roundOff);
      }
      if (mound) radius = raiseHumanBust(radius, mound, direction, cachedMoundOff);
      if (wall && cosTurn > 0) radius = roundHumanLess(radius, cachedWall / cosTurn, HUMAN_WALL_CORNER * (cachedBreadth + cachedDepth) / 2);
      return radius * cachedClose;
    },
  };
}

/** Way from the bones to the wall at a place, straight from joint to joint and on beyond the ends. */
function wayToWall(wall: readonly number[], place: number): number {
  const bone: number = Math.min(wall.length - 2, Math.max(0, Math.floor(place)));
  return wall[bone]! + (wall[bone + 1]! - wall[bone]!) * (place - bone);
}

/** Share of its radius that a limb keeps towards a free end. */
function closeHumanLimb({ from, to, power }: IHumanLimbForm.IRound, place: number): number {
  const way: number = Math.min(1, Math.max(0, (place - from) / (to - from)));
  return AutoMovieGeometryMath.pow(1 - AutoMovieGeometryMath.pow(way, power), 1 / power);
}
