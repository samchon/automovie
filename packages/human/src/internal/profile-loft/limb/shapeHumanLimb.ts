import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_MEDIAN_CORNER } from "./HUMAN_MEDIAN_CORNER";
import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import { HUMAN_WALL_CORNER } from "./HUMAN_WALL_CORNER";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import type { IHumanMound } from "./IHumanMound";
import { lineHumanStations } from "./lineHumanStations";
import { raiseHumanBust } from "./raiseHumanBust";
import { roundHumanLess } from "./roundHumanLess";
import { roundHumanSection } from "./roundHumanSection";
import { roundHumanTrunkSection } from "./roundHumanTrunkSection";

/**
 * Own: share of the mean radius over which a skin comes to a wall and leaves it along the limb. It rounds the edge there to
 * a radius of some 80 mm on a thigh of 90 mm that leaves it at 20 degrees, and takes 1.4 mm from one that only touches the wall.
 */
const EASE: number = 0.06;
/** A swelling is nothing beyond this many of its spans: exp(-16) of a height is below a thousandth of a micrometre per millimetre. */
const SPANS: number = 4;
/** Way over which the slopes beside a corner are read, in bones. */
const SLOPE: number = 1e-4;
/** A line without a corner has nothing over it. */
const FLAT: readonly [median: number, beside: number] = [0, 0];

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
  { stations, swellings, hip, shoulder: ridge, reach: { round = [], even, wall } }: IHumanLimbForm, radii: readonly number[],
  heights: Readonly<Record<string, number>>, mound?: IHumanMound,
  preparedLifts?: readonly shapeHumanLimb.ILift[],
): shapeHumanLimb.ISkin {
  /** Runs through the stations that have a value of their own. */
  const line = (
    value: (station: IHumanLimbForm.IStation, radius: number) => number | null, on?: IHumanLimbForm.IStation["corner"] | "shoulder", leans?: boolean,
  ): (place: number) => number => {
    const [places, values]: [number[], number[]] = [[], []];
    let corner: number | undefined;
    let shoulder: number | undefined;
    let acromion: number | undefined;
    let through: number | undefined;
    let lean: readonly [number, number] | undefined;
    stations.forEach((station, i) => {
      const own: number | null = value(station, radii[i]!);
      if (own === null) return;
      if (on && on !== "shoulder" && station.corner === on) corner = places.length;
      if ((leans || on === "shoulder") && station.corner === "front" && station.beside !== undefined)
        shoulder = places.length;
      if (leans && lineHumanStations.isAcromion(station)) acromion = places.length;
      if (leans && station.through) through = places.length;
      if (leans && station.lean !== undefined)
        lean = [places.length, station.lean];
      places.push(station.place);
      values.push(own);
    });
    if (!even) return lineHumanStations(places, values, corner, lean, shoulder, acromion, through);
    // The same line in the mirror of its first point, which it therefore passes without a slope.
    // Mirror only the lower span. Mirroring the neck would feed its trial
    // breadths back into the abdomen through the other end of the spline.
    const split = shoulder ?? corner;
    const [first, ...rest]: number[] = split === undefined
      ? places
      : places.slice(0, split + 1);
    return lineHumanStations(
      [...rest.map((place) => 2 * first! - place).reverse(), ...places],
      [...values.slice(1, rest.length + 1).reverse(), ...values],
      corner === undefined ? undefined : corner + rest.length,
      lean && [lean[0] + rest.length, lean[1]],
      shoulder === undefined ? undefined : shoulder + rest.length,
      acromion === undefined ? undefined : acromion + rest.length,
      through === undefined ? undefined : through + rest.length,
    );
  };
  // Each side runs as a line of its own from the bone. Lines of the breadth and of the middle would both be level at the narrowest
  // station, and the outer side of a shoulder with them, wherever it falls there.
  const [inner, outer]: ((place: number) => number)[] = [1, -1].map((way) =>
    line(
      ({ ratio, alone, side }, radius) => (alone && alone !== "side"
        ? null
        : (2 / (1 + ratio) + way * side) * radius),
      undefined,
      true,
    ),
  );
  const breadth = (place: number): number => (inner!(place) +
    outer!(place)) /
    2;
  const taper = ridge && shoulderTaper(stations, breadth);
  const before = (
    { front, ratio, alone, median }: IHumanLimbForm.IStation,
    radius: number,
  ): number | null =>
    ((alone && alone !== "front") || median?.front === null
      ? null
      : (front + 2 * ratio / (1 + ratio)) * radius);
  const square: (place: number) => number = line((station) => (station.alone
    ? null
    : station.square));
  // The quarters meet on the axes, where neither of the two shows.
  const squareAhead: (place: number) => number = line(
    (station) => (station.alone ? null : (station.squareAhead ?? station.square)),
  );
  const side = (place: number): number => (inner!(place) - outer!(place)) / 2;
  // The front and the back run as lines of their own from the bone, so neither follows the other nor the middle between them.
  const ahead: (place: number) => number = line(before, "front");
  // The section middle stays C1-smooth across the notch bend so `overFront` cancels the corner at every direction, not only on the median.
  const front: (place: number) => number = line((station, radius) => {
    if (station.median?.middle !== undefined) return station.median.middle;
    if (station.alone) return null;
    if (station.median?.front === null)
      return ahead(station.place) - 2 * radius * station.ratio / (1 + station.ratio);
    return station.front * radius;
  }, "shoulder");
  const depth = (place: number): number => ahead(place) - front(place);
  const behind: (place: number) => number = line((station, radius) =>
    (station.alone === "side" || station.median?.behind === null ? null : (station.behind ?? 2 * station.ratio / (1 + station.ratio) - station.front) * radius), "behind");
  /** What lies over the corner of a line on the median and beside it, where a parabola leads from one slope to the other. */
  const over = (
    corner: NonNullable<IHumanLimbForm.IStation["corner"]>, read: (
      place: number,
    ) => number,
  ): (place: number) => readonly [median: number, beside: number] => {
    const at: number | undefined = stations.find(
      (station) => station.corner === corner,
    )?.place;
    if (at === undefined) return () => FLAT;
    const turn: number = (read(at + SLOPE) - 2 * read(at) +
      read(at - SLOPE)) /
      SLOPE;
    const fill = (place: number, way: number): number => {
      const left: number = Math.max(0, way - Math.abs(place - at));
      return turn * left * left / (4 * way);
    };
    return (place) => [
      fill(place, HUMAN_MEDIAN_CORNER.least),
      fill(place, HUMAN_MEDIAN_CORNER.way),
    ];
  };
  const [overFront, overBehind]: ReturnType<typeof over>[] = [
    over("front", ahead),
    over("behind", behind),
  ];
  const lifts: readonly shapeHumanLimb.ILift[] = preparedLifts ??
    shapeHumanLimb.prepareLifts(swellings, heights);
  let cachedPlace: number | undefined;
  let cachedBreadth: number = 0;
  let cachedTaper: number = 0;
  let cachedDepth: number = 0;
  let cachedBehind: number = 0;
  let cachedOverFront: readonly [median: number, beside: number] = FLAT;
  let cachedOverBehind: readonly [median: number, beside: number] = FLAT;
  let cachedSquare: number = 0;
  let cachedSquareAhead: number = 0;
  const outline = hip ? roundHumanTrunkSection : roundHumanSection;
  let cachedRound: ReturnType<typeof roundHumanSection> = outline(0);
  let cachedRoundAhead: ReturnType<typeof roundHumanSection> = cachedRound;
  let cachedClose: number = 1;
  let cachedCloseFront: number = 1;
  let cachedMoundOff: number = 0;
  let cachedWall: number = 0;
  let cachedCorner: number = 0;
  let activeCount: number = 0;
  const activeDir: Float64Array = new Float64Array(lifts.length);
  const activeWidth: Float64Array = new Float64Array(lifts.length);
  const activeAlong2: Float64Array = new Float64Array(lifts.length);
  const activeHeight: Float64Array = new Float64Array(lifts.length);

  const preparePlace = (place: number): void => {
    cachedPlace = place;
    cachedBreadth = breadth(place);
    cachedTaper = taper ? taper(place, cachedBreadth) : 0;
    cachedDepth = depth(place);
    cachedBehind = behind(place) + front(place);
    cachedOverFront = overFront!(place);
    cachedOverBehind = overBehind!(place);
    cachedSquare = square(place);
    cachedSquareAhead = squareAhead(place);
    cachedRound = outline(cachedSquare);
    cachedRoundAhead = outline(cachedSquareAhead);
    let close: number = 1;
    let closeFront: number = 1;
    for (let i: number = 0; i < round.length; ++i) {
      const end: IHumanLimbForm.IRound = round[i]!;
      const own: number = closeHumanLimb(end, place);
      close *= own;
      closeFront *= end.front === undefined
        ? own
        : closeHumanLimb({ ...end, power: end.front }, place);
    }
    cachedClose = close;
    cachedCloseFront = closeFront;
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
    // The more of the skin goes past the wall, the rounder the corner at which it turns into it. A skin that only touches the wall stays nearly round.
    const mean: number = (cachedBreadth + cachedDepth) / 2;
    cachedCorner =
      wall ? Math.min(HUMAN_WALL_CORNER * mean, Math.max(EASE * mean, radiusAt(0, false) - cachedWall)) : 0;
  };

  /** Skin at the prepared place before a free end closes it, cut at the wall or whole. */
  const radiusAt = (
    direction: number,
    walled: boolean,
    terms?: shapeHumanLimb.ITerms,
    collect?: number[],
  ): number => {
    const grid = Number.isInteger(direction) && direction >= 0 && direction < HUMAN_TAPE_DIRECTIONS.length && !Object.is(direction, -0)
      ? HUMAN_TAPE_DIRECTIONS[direction]
      : undefined;
    const negGrid = grid === undefined && Number.isInteger(direction) && direction < 0 && -direction < HUMAN_TAPE_DIRECTIONS.length
      ? HUMAN_TAPE_DIRECTIONS[-direction]
      : undefined;
    const turn: number = grid === undefined && negGrid === undefined ? direction * Math.PI / 180 : 0;
    const sinTurn: number = grid !== undefined ? grid.sin : negGrid !== undefined ? -negGrid.sin : AutoMovieGeometryMath.sin(turn);
    const cosTurn: number = grid !== undefined ? grid.cos : negGrid !== undefined ? negGrid.cos : AutoMovieGeometryMath.cos(turn);
    let deep: number = sinTurn < 0 ? cachedBehind : cachedDepth;
    const [median, beside]: readonly [number, number] = sinTurn < 0
      ? cachedOverBehind
      : cachedOverFront;
    if (beside !== 0) {
      const aside: number = AutoMovieGeometryMath.shortestDegrees(direction - (sinTurn < 0 ? 270 : 90)) /
        HUMAN_MEDIAN_CORNER.width;
      deep +=
        beside + (median -
        beside) * AutoMovieGeometryMath.exp(-aside * aside);
    }
    const along = sinTurn / deep;
    let across = cosTurn / cachedBreadth;
    if (cachedTaper !== 0) {
      // ESTIMATE: the squared cosine of twice the section angle left
      // half the ledge 22.5 degrees off either axis. Cubing that share
      // leaves an eighth, with the same width and tangent at both axes.
      const x = across * across;
      const z = along * along;
      const twice = (x - z) / (x + z);
      const keep = twice * twice;
      across = cosTurn / (cachedBreadth + cachedTaper * (1 - keep * keep * keep));
    }
    let radius: number = (sinTurn < 0 ? cachedRound : cachedRoundAhead)(across, along);
    if (terms) {
      for (
        let i: number = terms.starts[direction]!;
        i < terms.starts[direction +
        1]!;
        ++i
      )
        radius += terms.values[i]!;
    } else for (let i: number = 0; i < activeCount; ++i) {
      const roundOff: number = AutoMovieGeometryMath.shortestDegrees(direction - activeDir[i]!) /
        activeWidth[i]!;
      if (roundOff > SPANS || roundOff < -SPANS) continue;
      const value: number = activeHeight[i]! *
        AutoMovieGeometryMath.exp(-activeAlong2[i]! - roundOff * roundOff);
      collect?.push(value);
      radius += value;
    }
    if (mound)
      radius = raiseHumanBust(radius, mound, direction, cachedMoundOff);
    if (!walled || cosTurn <= 0) return radius;
    return roundHumanLess(radius, cachedWall / cosTurn, cachedCorner);
  };

  const closeAt = (sinTurn: number): number =>
    sinTurn > 0 && cachedCloseFront !== cachedClose
      ? cachedClose + (cachedCloseFront - cachedClose) * sinTurn * sinTurn
      : cachedClose;

  return {
    outline,
    middle: (place) => [side(place), front(place)],
    sample: (place, terms, previous) => {
      if (!Object.is(place, cachedPlace)) preparePlace(place);
      // The spline neighbours, a lean and the wall have all acted by now. A changed middle matters
      // only through the depth behind it and the distance to the wall. The tape reads radii alone.
      const section = mound ? undefined : [
        place, cachedBreadth, cachedDepth, cachedBehind, ...cachedOverFront, ...cachedOverBehind, cachedTaper,
        cachedSquare, cachedSquareAhead, cachedClose, cachedCloseFront, cachedWall, cachedCorner, wall ? 1 : 0, hip ? 1 : 0,
      ];
      if (section && previous?.section && previous.terms === terms &&
        section.every((value, i) => Object.is(value, previous.section![i]))) return previous;
      const radii: Float64Array = new Float64Array(HUMAN_TAPE_DIRECTIONS.length);
      if (terms || !activeCount) {
        for (let i: number = 0; i < radii.length; ++i)
          radii[i] = radiusAt(i, wall !== undefined, terms) * closeAt(HUMAN_TAPE_DIRECTIONS[i]!.sin);
      } else {
        const starts: Uint32Array = new Uint32Array(radii.length + 1);
        const values: number[] = [];
        for (let i: number = 0; i < radii.length; ++i) {
          radii[i] = radiusAt(i, wall !== undefined, undefined, values) * closeAt(HUMAN_TAPE_DIRECTIONS[i]!.sin);
          starts[i + 1] = values.length;
        }
        return { section, radii, terms: { starts, values: Float64Array.from(values) } };
      }
      return { section, radii, terms };
    },
    radius: (place, direction) => {
      if (!Object.is(place, cachedPlace)) preparePlace(place);
      return radiusAt(direction, wall !== undefined) * closeAt(AutoMovieGeometryMath.sin(direction * Math.PI / 180));
    },
    radiusUnwalled: (place, direction) => {
      if (!Object.is(place, cachedPlace)) preparePlace(place);
      return radiusAt(direction, false) * closeAt(AutoMovieGeometryMath.sin(direction * Math.PI / 180));
    },
  };
}

export namespace shapeHumanLimb {
  /** One pre-expanded swelling entry and its resolved height in millimetres, reusable within a single fit request. */
  export type ILift = readonly [
    Pick<IHumanLimbForm.ISwelling, "place" | "direction" | "above" | "below" | "width">,
    number,
  ];

  /** Expand paired swellings and bind their heights once for all rounds of a single limb fit. */
  export function prepareLifts(
    swellings: IHumanLimbForm["swellings"],
    heights: Readonly<Record<string, number>>,
  ): readonly ILift[] {
    const lifts: ILift[] = [];
    for (const [name, swelling] of Object.entries(swellings)) {
      const height: number = heights[name]!;
      lifts.push([swelling, height]);
      if (swelling.paired)
        lifts.push([{ ...swelling, direction: 180 - swelling.direction }, height]);
    }
    return lifts;
  }

  /** Individual lifts in drawing order. Adding a subtotal would round a different sum. */
  export interface ITerms {
    readonly starts: Uint32Array;
    readonly values: Float64Array;
  }

  /** A reading in a single fit. Its radii and the individual lifts are read only. */
  export interface ISample {
    readonly radii: Float64Array;
    readonly terms: ITerms | undefined;
    readonly section: readonly number[] | undefined;
  }

  export interface ISkin extends IHumanLimbSkin {
    /** Use the same curve for a trial change of the corners as for the skin. */
    readonly outline: typeof roundHumanSection;
    /** A tape's radii at whole degrees. Only trials with the same place, marks and heights may share the lifts. */
    sample(place: number, terms?: ITerms, previous?: ISample): ISample;
    /** Radius before any parting wall cuts the inner side. */
    radiusUnwalled(place: number, direction: number): number;
  }
}

/**
 * Where the notch is below the acromion the two stations hold the same
 * width on the side. Carrying that shelf across the chest puts a ledge
 * on both the clavicle and the shoulder blade. Give their diagonals a
 * single turn between the neighbouring sections.
 */
function shoulderTaper(
  stations: IHumanLimbForm["stations"], breadth: (place: number) => number,
): ((place: number, width: number) => number) | undefined {
  const sides = stations.filter((station) => !station.alone || station.alone === "side");
  const joint = sides.findIndex(lineHumanStations.isAcromion);
  if (joint < 2 || joint + 1 >= sides.length || sides[joint - 1]!.corner !== "front") return undefined;
  const notch = sides[joint - 1]!.place;
  const edge = sides[joint]!.place;
  const room = Math.min(notch - sides[joint - 2]!.place, sides[joint + 1]!.place - edge);
  const low = notch - room;
  const high = edge + room;
  const span = high - low;
  return (place, width) => {
    if (place <= low || place >= high) return 0;
    const t = (place - low) / span;
    const rest = 1 - t;
    // Blend two points on the fitted curve. Each moves one for one
    // with the section at its own end, while the other has zero weight
    // and slope there. Their weighted place is exactly the query, so a
    // straight taper passes unchanged and neither reading extrapolates.
    const inset = span * t * rest;
    const mix = t * t / (t * t + rest * rest);
    const lower = breadth(low + inset);
    const upper = breadth(high - inset);
    return lower + mix * (upper - lower) - width;
  };
}

/** Way from the bones to the wall at a place, straight from joint to joint and on beyond the ends. */
function wayToWall(wall: readonly number[], place: number): number {
  const bone: number = Math.min(
    wall.length - 2,
    Math.max(0, Math.floor(place)),
  );
  return wall[bone]! + (wall[bone + 1]! - wall[bone]!) * (place - bone);
}

/** Share of its radius that a limb keeps towards a free end. */
function closeHumanLimb(
  { from, to, power }: IHumanLimbForm.IRound,
  place: number,
): number {
  const way: number = Math.min(1, Math.max(0, (place - from) / (to - from)));
  return AutoMovieGeometryMath.pow(
    1 - AutoMovieGeometryMath.pow(way, power),
    1 / power,
  );
}
