import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import { HUMAN_WALL_CORNER } from "./HUMAN_WALL_CORNER";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import type { IHumanMound } from "./IHumanMound";
import { lineHumanStations } from "./lineHumanStations";
import { raiseHumanBust } from "./raiseHumanBust";
import { roundHumanLess } from "./roundHumanLess";
import { roundHumanSection } from "./roundHumanSection";

/** A swelling is nothing beyond this many of its spans: exp(-16) of a height is below a thousandth of a micrometre per millimetre. */
const SPANS: number = 4;

/**
 * Skin of a limb: a section round the bones, an ellipse or squarer, that carries the
 * limb's swellings. Behind the bones it can be flatter or deeper than before them.
 *
 * `lineHumanStations` carries the section from station to station. A swelling adds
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
  const line = (
    value: (station: IHumanLimbForm.IStation, radius: number) => number | null, on?: IHumanLimbForm.IStation["corner"],
  ): (place: number) => number => {
    const [places, values]: [number[], number[]] = [[], []];
    let corner: number | undefined;
    stations.forEach((station, i) => {
      const own: number | null = value(station, radii[i]!);
      if (own === null) return;
      if (on && station.corner === on) corner = places.length;
      places.push(station.place);
      values.push(own);
    });
    if (!even) return lineHumanStations(places, values, corner);
    // The same line in the mirror of its first point, which it therefore passes without a slope.
    const [first, ...rest]: number[] = places;
    return lineHumanStations(
      [...rest.map((place) => 2 * first! - place).reverse(), ...places], [...values.slice(1).reverse(), ...values],
      corner === undefined ? undefined : corner + rest.length);
  };
  const breadth: (place: number) => number = line(({ ratio, alone }, radius) => (alone === "front" ? null : 2 * radius / (1 + ratio)));
  const before = ({ front, ratio, alone }: IHumanLimbForm.IStation, radius: number): number | null =>
    (alone === "side" ? null : (front + 2 * ratio / (1 + ratio)) * radius);
  // The front half bends where the front does, so the middle runs on through the bend.
  const depth: (place: number) => number = line((station, radius) => {
    const skin: number | null = before(station, radius);
    if (station.median?.middle !== undefined && skin !== null) return skin - station.median.middle;
    return station.alone ? null : 2 * radius * station.ratio / (1 + station.ratio);
  }, "front");
  const square: (place: number) => number = line((station) => (station.alone ? null : station.square));
  // The quarters meet on the axes, where neither of the two shows.
  const squareAhead: (place: number) => number = line((station) => (station.alone ? null : station.squareAhead ?? station.square));
  const side: (place: number) => number = line((station, radius) => (station.alone ? null : station.side * radius));
  // The front and the back run as lines of their own from the bone, so neither follows the other nor the middle between them.
  const ahead: (place: number) => number = line(before, "front");
  const behind: (place: number) => number = line((station, radius) =>
    (station.alone === "side" || station.median?.behind === null ? null : (station.behind ?? 2 * station.ratio / (1 + station.ratio) - station.front) * radius), "behind");
  const front = (place: number): number => ahead(place) - depth(place);
  const lifts: [Pick<IHumanLimbForm.ISwelling, "place" | "direction" | "above" | "below" | "width">, number][] = [];
  for (const [name, swelling] of Object.entries(swellings)) {
    lifts.push([swelling, heights[name]!]);
    if (swelling.paired) lifts.push([{ ...swelling, direction: 180 - swelling.direction }, heights[name]!]);
  }
  let cachedPlace: number = Number.NaN;
  let cachedBreadth: number = 0;
  let cachedDepth: number = 0;
  let cachedBehind: number = 0;
  let cachedRound: ReturnType<typeof roundHumanSection> = roundHumanSection(0);
  let cachedRoundAhead: ReturnType<typeof roundHumanSection> = cachedRound;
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
    cachedBreadth = breadth(place);
    cachedDepth = depth(place);
    cachedBehind = behind(place) + front(place);
    cachedRound = roundHumanSection(square(place));
    cachedRoundAhead = roundHumanSection(squareAhead(place));
    let close: number = 1;
    for (let i: number = 0; i < round.length; ++i) close *= closeHumanLimb(round[i]!, place);
    cachedClose = close;
    cachedMoundOff = mound ? place - mound.place : 0;
    cachedWall = wall ? wayToWall(wall, place) - side(place) : 0;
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
    middle: (place) => [side(place), front(place)],
    radius: (place, direction) => {
      if (!Object.is(place, cachedPlace)) preparePlace(place);
      const turn: number = direction * Math.PI / 180;
      const grid = Number.isInteger(direction) && direction >= 0 && direction < HUMAN_TAPE_DIRECTIONS.length && !Object.is(direction, -0)
        ? HUMAN_TAPE_DIRECTIONS[direction] : undefined;
      const sinTurn: number = grid?.sin ?? AutoMovieGeometryMath.sin(turn);
      const cosTurn: number = grid?.cos ?? AutoMovieGeometryMath.cos(turn);
      const wave: number = grid?.square ?? 1 - AutoMovieGeometryMath.cos(4 * turn);
      let radius: number = sinTurn < 0 ? cachedRound(cosTurn / cachedBreadth, sinTurn / cachedBehind, wave)
        : cachedRoundAhead(cosTurn / cachedBreadth, sinTurn / cachedDepth, wave);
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
